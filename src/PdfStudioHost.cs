using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace PdfStudio
{
    static class Program
    {
        private const int DefaultPort = 3457;
        private const int MaxCacheEntries = 1500;
        private const long MaxBodyBytes = 80L * 1024L * 1024L;
        private const string MutexName = "Local\\PDF_Studio_Portable_Mutex";

        private static readonly string PortFilePath = Path.Combine(Path.GetTempPath(), "pdf_studio_port.txt");
        private static readonly string WinFontsDir = Path.Combine(
            Environment.GetEnvironmentVariable("WINDIR") ?? "C:\\Windows", "Fonts");

        private static readonly HashSet<string> AllowedFonts = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "pala.ttf", "palab.ttf", "palai.ttf", "palabi.ttf",
            "times.ttf", "timesbd.ttf", "timesi.ttf", "timesbi.ttf",
            "georgia.ttf", "georgiab.ttf", "georgiai.ttf", "georgiaz.ttf",
            "calibri.ttf", "calibrib.ttf", "calibrii.ttf", "calibriz.ttf",
            "arial.ttf", "arialbd.ttf", "ariali.ttf", "arialbi.ttf"
        };

        private static readonly Dictionary<string, ResourceInfo> StaticRoutes = new Dictionary<string, ResourceInfo>(StringComparer.OrdinalIgnoreCase)
        {
            { "/", new ResourceInfo("index.html.gz", "text/html; charset=utf-8", "no-cache") },
            { "/index.html", new ResourceInfo("index.html.gz", "text/html; charset=utf-8", "no-cache") },
            { "/style.css", new ResourceInfo("style.css.gz", "text/css; charset=utf-8", "no-cache") },
            { "/app.js", new ResourceInfo("app.js.gz", "application/javascript; charset=utf-8", "no-cache") },
            { "/vendor/pdf.min.js", new ResourceInfo("pdf.min.js.gz", "application/javascript; charset=utf-8", "public, max-age=86400") },
            { "/vendor/pdf.worker.min.js", new ResourceInfo("pdf.worker.min.js.gz", "application/javascript; charset=utf-8", "public, max-age=86400") },
            { "/vendor/pdf-lib.min.js", new ResourceInfo("pdf-lib.min.js.gz", "application/javascript; charset=utf-8", "public, max-age=86400") },
            { "/vendor/fontkit.umd.min.js", new ResourceInfo("fontkit.umd.min.js.gz", "application/javascript; charset=utf-8", "public, max-age=86400") }
        };

        private static readonly object CacheLock = new object();
        private static readonly Dictionary<string, LinkedListNode<CacheEntry>> CacheMap = new Dictionary<string, LinkedListNode<CacheEntry>>(StringComparer.Ordinal);
        private static readonly LinkedList<CacheEntry> CacheList = new LinkedList<CacheEntry>();

        private static readonly object FontCacheLock = new object();
        private static readonly Dictionary<string, byte[]> FontCache = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);

        private static readonly object ResourceCacheLock = new object();
        private static readonly Dictionary<string, byte[]> GzipResourceCache = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);

        private static HttpClient httpClient;
        private static TcpListener listener;
        private static volatile bool isRunning;
        private static int activePort = DefaultPort;
        private static string baseDir;
        private static string dataDir;
        private static string saveDir;
        private static string txtFile;
        private static Control uiInvoker;
        private static NotifyIcon trayIcon;
        private static Mutex appMutex;

        [STAThread]
        static void Main(string[] args)
        {
            bool noBrowser = false;
            if (args != null)
            {
                for (int i = 0; i < args.Length; i++)
                {
                    if (string.Equals(args[i], "--no-browser", StringComparison.OrdinalIgnoreCase))
                    {
                        noBrowser = true;
                    }
                }
            }

            bool createdNew;
            try
            {
                appMutex = new Mutex(true, MutexName, out createdNew);
            }
            catch
            {
                createdNew = true;
            }

            if (!createdNew)
            {
                int existingPort = ReadSavedPort();
                if (!noBrowser)
                {
                    OpenAppWindow("http://127.0.0.1:" + existingPort, true);
                }
                return;
            }

            try
            {
                // Garante TLS 1.2 no .NET Framework 4.x
                ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | SecurityProtocolType.Tls12;
                ServicePointManager.DefaultConnectionLimit = 16;

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                baseDir = AppDomain.CurrentDomain.BaseDirectory;
                InitPortableDataDir();

                httpClient = new HttpClient();
                httpClient.Timeout = TimeSpan.FromSeconds(10);
                httpClient.DefaultRequestHeaders.TryAddWithoutValidation(
                    "User-Agent",
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
                );

                // Controle oculto criado na thread STA para invocar OpenFileDialog e Application.Exit()
                uiInvoker = new Control();
                IntPtr forceHandle = uiInvoker.Handle;
                if (forceHandle == IntPtr.Zero) { /* apenas garante criação do handle */ }

                StartTcpServer();
                SetupTrayIcon();

                if (!noBrowser)
                {
                    OpenAppWindow("http://127.0.0.1:" + activePort, true);
                }

                Application.Run();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Erro ao iniciar o PDF Studio:\n\n" + ex.Message,
                    "PDF Studio",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
            finally
            {
                ShutdownResources();
            }
        }

        private static void InitPortableDataDir()
        {
            string candidate = baseDir;
            try
            {
                string testDir = Path.Combine(candidate, "Salvos");
                if (!Directory.Exists(testDir)) Directory.CreateDirectory(testDir);
                string probe = Path.Combine(testDir, ".write_test_" + Guid.NewGuid().ToString("N"));
                File.WriteAllText(probe, "ok");
                File.Delete(probe);
                dataDir = candidate;
            }
            catch
            {
                dataDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "PDF_Studio"
                );
                if (!Directory.Exists(dataDir)) Directory.CreateDirectory(dataDir);
            }

            saveDir = Path.Combine(dataDir, "Salvos");
            txtFile = Path.Combine(dataDir, "t.txt");
            if (!Directory.Exists(saveDir))
            {
                try { Directory.CreateDirectory(saveDir); } catch { }
            }
        }

        private static int ReadSavedPort()
        {
            try
            {
                if (File.Exists(PortFilePath))
                {
                    int p;
                    if (int.TryParse(File.ReadAllText(PortFilePath).Trim(), out p) && p > 0 && p <= 65535)
                    {
                        return p;
                    }
                }
            }
            catch { }
            return DefaultPort;
        }

        private static void StartTcpServer()
        {
            try
            {
                listener = new TcpListener(IPAddress.Loopback, DefaultPort);
                listener.Start();
                activePort = DefaultPort;
            }
            catch
            {
                listener = new TcpListener(IPAddress.Loopback, 0);
                listener.Start();
                activePort = ((IPEndPoint)listener.LocalEndpoint).Port;
            }

            try { File.WriteAllText(PortFilePath, activePort.ToString()); } catch { }

            isRunning = true;
            Thread acceptThread = new Thread(AcceptLoop);
            acceptThread.IsBackground = true;
            acceptThread.Start();
        }

        private static void AcceptLoop()
        {
            while (isRunning)
            {
                try
                {
                    TcpClient client = listener.AcceptTcpClient();
                    client.NoDelay = true;
                    ThreadPool.QueueUserWorkItem(HandleClientSafe, client);
                }
                catch
                {
                    if (!isRunning) break;
                }
            }
        }

        private static void HandleClientSafe(object state)
        {
            TcpClient client = (TcpClient)state;
            try
            {
                using (client)
                {
                    client.ReceiveTimeout = 30000;
                    client.SendTimeout = 60000;
                    using (NetworkStream stream = client.GetStream())
                    {
                        HandleHttpRequest(stream);
                    }
                }
            }
            catch { }
        }

        private static void HandleHttpRequest(NetworkStream stream)
        {
            HttpReq req = ReadHttpRequest(stream);
            if (req == null) return;

            string rawPath = req.Path;
            int qIdx = rawPath.IndexOf('?');
            string pathname = qIdx >= 0 ? rawPath.Substring(0, qIdx) : rawPath;
            string query = qIdx >= 0 ? rawPath.Substring(qIdx + 1) : "";
            pathname = Uri.UnescapeDataString(pathname);
            Dictionary<string, string> queryParams = ParseQueryString(query);

            try
            {
                // 1. Recursos estáticos embutidos (GZip)
                ResourceInfo resInfo;
                if (req.Method == "GET" && StaticRoutes.TryGetValue(pathname, out resInfo))
                {
                    ServeEmbeddedResource(stream, req, resInfo);
                    return;
                }

                // 2. Fontes TrueType do sistema (whitelist estrita)
                if (req.Method == "GET" && pathname.StartsWith("/api/font/", StringComparison.OrdinalIgnoreCase))
                {
                    string requested = pathname.Substring("/api/font/".Length).Trim();
                    string baseFont = Path.GetFileName(requested);
                    if (string.IsNullOrEmpty(requested) || !string.Equals(requested, baseFont, StringComparison.Ordinal) || !AllowedFonts.Contains(baseFont))
                    {
                        SendJson(stream, 403, "Forbidden", new Dictionary<string, object> { { "error", "Fonte não permitida." } });
                        return;
                    }
                    byte[] fontBytes = GetSystemFontBytes(baseFont);
                    if (fontBytes == null)
                    {
                        SendJson(stream, 404, "Not Found", new Dictionary<string, object> { { "error", "Fonte não encontrada." } });
                        return;
                    }
                    SendBytes(stream, 200, "OK", "font/ttf", fontBytes, "public, max-age=86400", null);
                    return;
                }

                // 3. Verificação de caminho PDF
                if (req.Method == "POST" && pathname == "/api/pdf-check")
                {
                    Dictionary<string, object> body = ParseJsonObject(req.Body);
                    string inputPath = GetString(body, "path");
                    string normalized = NormalizeUserPath(inputPath);
                    if (string.IsNullOrEmpty(normalized))
                    {
                        SendJson(stream, 400, "Bad Request", new Dictionary<string, object> { { "error", "Digite ou cole o caminho de um arquivo PDF." } });
                        return;
                    }
                    if (!File.Exists(normalized) && !Directory.Exists(normalized))
                    {
                        SendJson(stream, 404, "Not Found", new Dictionary<string, object> { { "error", "Caminho não encontrado: " + normalized } });
                        return;
                    }
                    if (Directory.Exists(normalized))
                    {
                        SendJson(stream, 400, "Bad Request", new Dictionary<string, object> { { "error", "O caminho informado é uma pasta. Cole o caminho completo de um arquivo .pdf." } });
                        return;
                    }
                    if (!normalized.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
                    {
                        SendJson(stream, 400, "Bad Request", new Dictionary<string, object> { { "error", "O arquivo informado não é um PDF (.pdf)." } });
                        return;
                    }
                    FileInfo fi = new FileInfo(normalized);
                    SendJson(stream, 200, "OK", new Dictionary<string, object>
                    {
                        { "isDirectory", false },
                        { "fullPath", normalized },
                        { "name", fi.Name },
                        { "size", fi.Length }
                    });
                    return;
                }

                // 4. Streaming de PDF com suporte completo a HTTP Range (206 Partial Content)
                if (req.Method == "GET" && pathname == "/api/pdf")
                {
                    string targetPath = GetQueryValue(queryParams, "path");
                    ServePdfStream(stream, req, targetPath, "", false);
                    return;
                }

                // 5. Seletor nativo de arquivo PDF do Windows (STA direto, instantâneo)
                if (req.Method == "POST" && pathname == "/api/pick-pdf")
                {
                    Dictionary<string, object> body = ParseJsonObject(req.Body);
                    string curPath = NormalizeUserPath(GetString(body, "currentPath"));
                    string initialDir = (!string.IsNullOrEmpty(curPath) && File.Exists(curPath))
                        ? Path.GetDirectoryName(curPath)
                        : baseDir;

                    string chosen = null;
                    uiInvoker.Invoke((MethodInvoker)delegate
                    {
                        using (Form owner = new Form())
                        {
                            owner.TopMost = true;
                            owner.StartPosition = FormStartPosition.CenterScreen;
                            owner.ShowInTaskbar = false;
                            owner.Opacity = 0;
                            owner.Show();
                            using (OpenFileDialog dlg = new OpenFileDialog())
                            {
                                dlg.Title = "Selecione um arquivo PDF para traduzir e ouvir";
                                if (!string.IsNullOrEmpty(initialDir) && Directory.Exists(initialDir))
                                {
                                    dlg.InitialDirectory = initialDir;
                                }
                                dlg.Filter = "Arquivos PDF (*.pdf)|*.pdf|Todos os arquivos (*.*)|*.*";
                                dlg.Multiselect = false;
                                if (dlg.ShowDialog(owner) == DialogResult.OK)
                                {
                                    chosen = dlg.FileName;
                                }
                            }
                            owner.Close();
                        }
                    });

                    if (string.IsNullOrEmpty(chosen))
                    {
                        SendJson(stream, 200, "OK", new Dictionary<string, object> { { "cancelled", true } });
                    }
                    else
                    {
                        SendJson(stream, 200, "OK", new Dictionary<string, object> { { "cancelled", false }, { "fullPath", chosen } });
                    }
                    return;
                }

                // 6. Tradução com cache LRU
                if (req.Method == "POST" && pathname == "/api/translate")
                {
                    Dictionary<string, object> body = ParseJsonObject(req.Body);
                    string text = GetString(body, "text");
                    string targetLang = GetString(body, "targetLang");
                    string sourceLang = GetString(body, "sourceLang");
                    bool syncTxt = GetBool(body, "syncTxt");
                    if (string.IsNullOrEmpty(targetLang)) targetLang = "pt";
                    if (string.IsNullOrEmpty(sourceLang)) sourceLang = "auto";

                    TranslationResult result = TranslateFullText(text, targetLang, sourceLang);
                    if (syncTxt)
                    {
                        try { File.WriteAllText(txtFile, result.Translated ?? "", new UTF8Encoding(false)); } catch { }
                    }
                    SendJson(stream, 200, "OK", new Dictionary<string, object>
                    {
                        { "translated", result.Translated ?? "" },
                        { "detectedLang", result.DetectedLang ?? "auto" }
                    });
                    return;
                }

                // 7. Sincronização t.txt
                if (req.Method == "GET" && pathname == "/api/current")
                {
                    string txt = File.Exists(txtFile) ? File.ReadAllText(txtFile, Encoding.UTF8) : "";
                    SendJson(stream, 200, "OK", new Dictionary<string, object> { { "text", txt } });
                    return;
                }
                if (req.Method == "POST" && pathname == "/api/settext")
                {
                    Dictionary<string, object> body = ParseJsonObject(req.Body);
                    try { File.WriteAllText(txtFile, GetString(body, "text"), new UTF8Encoding(false)); } catch { }
                    SendJson(stream, 200, "OK", new Dictionary<string, object> { { "ok", true } });
                    return;
                }
                if (req.Method == "POST" && pathname == "/api/clear")
                {
                    try { File.WriteAllText(txtFile, "", new UTF8Encoding(false)); } catch { }
                    SendJson(stream, 200, "OK", new Dictionary<string, object> { { "ok", true } });
                    return;
                }

                // 8. Salvar PDF binário vetorial gerado no navegador
                if (req.Method == "POST" && pathname == "/api/save-pdf-bin")
                {
                    string rawName = GetQueryValue(queryParams, "name");
                    if (string.IsNullOrEmpty(rawName)) rawName = "traducao";
                    if (rawName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
                    {
                        rawName = rawName.Substring(0, rawName.Length - 4);
                    }
                    string safeBase = SafeFilename(rawName);
                    if (req.Body == null || req.Body.Length < 16)
                    {
                        SendJson(stream, 400, "Bad Request", new Dictionary<string, object> { { "error", "Arquivo PDF vazio ou inválido." } });
                        return;
                    }
                    if (!Directory.Exists(saveDir)) Directory.CreateDirectory(saveDir);
                    string outPdf = Path.Combine(saveDir, safeBase + ".pdf");
                    File.WriteAllBytes(outPdf, req.Body);
                    SendJson(stream, 200, "OK", new Dictionary<string, object>
                    {
                        { "name", safeBase },
                        { "size", req.Body.Length },
                        { "pdfPath", outPdf }
                    });
                    return;
                }

                // 9. Salvar metadados (.txt + .json) do PDF salvo
                if (req.Method == "POST" && pathname == "/api/save-meta")
                {
                    Dictionary<string, object> body = ParseJsonObject(req.Body);
                    string rawName = GetString(body, "name");
                    if (rawName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
                    {
                        rawName = rawName.Substring(0, rawName.Length - 4);
                    }
                    string safeBase = SafeFilename(rawName);
                    if (!Directory.Exists(saveDir)) Directory.CreateDirectory(saveDir);
                    string outPdf = Path.Combine(saveDir, safeBase + ".pdf");
                    string text = GetString(body, "text");
                    string original = GetString(body, "original");
                    string sourcePdfPath = GetString(body, "sourcePdfPath");
                    int pageCount = GetInt(body, "pageCount", 1);
                    int page = GetInt(body, "page", 1);

                    File.WriteAllText(Path.Combine(saveDir, safeBase + ".txt"), text, new UTF8Encoding(false));
                    Dictionary<string, object> meta = new Dictionary<string, object>
                    {
                        { "name", safeBase },
                        { "hasPdf", File.Exists(outPdf) },
                        { "vectorPdf", true },
                        { "pageCount", pageCount },
                        { "pdfPath", sourcePdfPath },
                        { "savedPdfPath", outPdf },
                        { "page", page },
                        { "text", text },
                        { "original", original },
                        { "savedAt", DateTime.UtcNow.ToString("o") }
                    };
                    File.WriteAllText(Path.Combine(saveDir, safeBase + ".json"), CreateSerializer().Serialize(meta), new UTF8Encoding(false));
                    SendJson(stream, 200, "OK", new Dictionary<string, object> { { "name", safeBase }, { "ok", true } });
                    return;
                }

                // 10. Salvar tradução simples de texto
                if (req.Method == "POST" && pathname == "/api/save")
                {
                    Dictionary<string, object> body = ParseJsonObject(req.Body);
                    string safeBase = SafeFilename(GetString(body, "name"));
                    if (!Directory.Exists(saveDir)) Directory.CreateDirectory(saveDir);
                    string text = GetString(body, "text");
                    string original = GetString(body, "original");
                    string pdfPath = GetString(body, "pdfPath");
                    object pageVal = body.ContainsKey("page") ? body["page"] : null;

                    Dictionary<string, object> meta = new Dictionary<string, object>
                    {
                        { "name", safeBase },
                        { "text", text },
                        { "original", original },
                        { "pdfPath", pdfPath },
                        { "page", pageVal },
                        { "savedAt", DateTime.UtcNow.ToString("o") }
                    };
                    File.WriteAllText(Path.Combine(saveDir, safeBase + ".json"), CreateSerializer().Serialize(meta), new UTF8Encoding(false));
                    File.WriteAllText(Path.Combine(saveDir, safeBase + ".txt"), text, new UTF8Encoding(false));
                    SendJson(stream, 200, "OK", new Dictionary<string, object> { { "name", safeBase } });
                    return;
                }

                // 11. Listar salvos
                if (req.Method == "GET" && pathname == "/api/saved")
                {
                    List<Dictionary<string, object>> list = new List<Dictionary<string, object>>();
                    if (Directory.Exists(saveDir))
                    {
                        string[] jsonFiles = Directory.GetFiles(saveDir, "*.json");
                        for (int i = 0; i < jsonFiles.Length; i++)
                        {
                            string jf = jsonFiles[i];
                            string name = Path.GetFileNameWithoutExtension(jf);
                            string pf = Path.Combine(saveDir, name + ".pdf");
                            bool hasPdf = File.Exists(pf);
                            long pdfSize = hasPdf ? new FileInfo(pf).Length : 0;
                            long mtime = ToUnixMilliseconds(File.GetLastWriteTimeUtc(jf));
                            int pageCount = 0;
                            try
                            {
                                Dictionary<string, object> meta = CreateSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(jf, Encoding.UTF8));
                                if (meta != null)
                                {
                                    pageCount = GetInt(meta, "pageCount", meta.ContainsKey("page") && meta["page"] != null ? 1 : 0);
                                }
                            }
                            catch { }

                            Dictionary<string, object> entry = new Dictionary<string, object>
                            {
                                { "name", name },
                                { "mtime", mtime },
                                { "hasPdf", hasPdf },
                                { "pageCount", pageCount > 0 ? (object)pageCount : null },
                                { "pdfSize", hasPdf ? (object)pdfSize : null },
                                { "pdfFullPath", hasPdf ? pf : "" }
                            };
                            list.Add(entry);
                        }
                        list.Sort(delegate(Dictionary<string, object> a, Dictionary<string, object> b)
                        {
                            return Convert.ToInt64(b["mtime"]).CompareTo(Convert.ToInt64(a["mtime"]));
                        });
                    }
                    SendJson(stream, 200, "OK", list);
                    return;
                }

                // 12. Abrir ou baixar PDF salvo (?download=1 salva direto em Downloads)
                if (req.Method == "GET" && pathname.StartsWith("/api/saved-pdf/", StringComparison.OrdinalIgnoreCase))
                {
                    string rawName = pathname.Substring("/api/saved-pdf/".Length);
                    if (rawName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
                    {
                        rawName = rawName.Substring(0, rawName.Length - 4);
                    }
                    string safeBase = SafeFilename(rawName);
                    string pdfFile = Path.Combine(saveDir, safeBase + ".pdf");
                    bool asAttachment = GetQueryValue(queryParams, "download") == "1";
                    ServePdfStream(stream, req, pdfFile, safeBase + ".pdf", asAttachment);
                    return;
                }

                // 13. Abrir metadados ou excluir item salvo
                if (pathname.StartsWith("/api/saved/", StringComparison.OrdinalIgnoreCase))
                {
                    string safeBase = SafeFilename(pathname.Substring("/api/saved/".Length));
                    string jf = Path.Combine(saveDir, safeBase + ".json");
                    string tf = Path.Combine(saveDir, safeBase + ".txt");
                    string pf = Path.Combine(saveDir, safeBase + ".pdf");

                    if (req.Method == "GET")
                    {
                        if (!File.Exists(jf))
                        {
                            SendJson(stream, 404, "Not Found", new Dictionary<string, object> { { "error", "Tradução não encontrada." } });
                            return;
                        }
                        byte[] raw = File.ReadAllBytes(jf);
                        SendBytes(stream, 200, "OK", "application/json; charset=utf-8", raw, "no-store", null);
                        return;
                    }
                    if (req.Method == "DELETE")
                    {
                        try { if (File.Exists(jf)) File.Delete(jf); } catch { }
                        try { if (File.Exists(tf)) File.Delete(tf); } catch { }
                        try { if (File.Exists(pf)) File.Delete(pf); } catch { }
                        SendJson(stream, 200, "OK", new Dictionary<string, object> { { "ok", true } });
                        return;
                    }
                }

                // 14. Encerramento limpo solicitado pelo botão da interface
                if (req.Method == "POST" && pathname == "/api/shutdown")
                {
                    SendJson(stream, 200, "OK", new Dictionary<string, object> { { "ok", true } });
                    ThreadPool.QueueUserWorkItem(delegate
                    {
                        Thread.Sleep(200);
                        try
                        {
                            uiInvoker.BeginInvoke((MethodInvoker)delegate { Application.Exit(); });
                        }
                        catch
                        {
                            Environment.Exit(0);
                        }
                    });
                    return;
                }

                SendBytes(stream, 404, "Not Found", "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Rota não encontrada"), "no-store", null);
            }
            catch (Exception ex)
            {
                SendJson(stream, 500, "Internal Server Error", new Dictionary<string, object> { { "error", ex.Message } });
            }
        }

        // ================= RECURSOS EMBUTIDOS (GZIP) =================
        private static void ServeEmbeddedResource(NetworkStream stream, HttpReq req, ResourceInfo info)
        {
            byte[] gzBytes = GetEmbeddedGzipBytes(info.ResourceName);
            if (gzBytes == null)
            {
                SendBytes(stream, 404, "Not Found", "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Recurso ausente: " + info.ResourceName), "no-store", null);
                return;
            }

            string acceptEnc;
            req.Headers.TryGetValue("accept-encoding", out acceptEnc);
            bool acceptsGzip = !string.IsNullOrEmpty(acceptEnc) && acceptEnc.IndexOf("gzip", StringComparison.OrdinalIgnoreCase) >= 0;

            if (acceptsGzip)
            {
                Dictionary<string, string> extra = new Dictionary<string, string> { { "Content-Encoding", "gzip" } };
                SendBytes(stream, 200, "OK", info.ContentType, gzBytes, info.CacheControl, extra);
            }
            else
            {
                byte[] plain = DecompressGzip(gzBytes);
                SendBytes(stream, 200, "OK", info.ContentType, plain, info.CacheControl, null);
            }
        }

        private static byte[] GetEmbeddedGzipBytes(string resourceName)
        {
            lock (ResourceCacheLock)
            {
                byte[] cached;
                if (GzipResourceCache.TryGetValue(resourceName, out cached)) return cached;
                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream s = asm.GetManifestResourceStream(resourceName))
                {
                    if (s == null) return null;
                    using (MemoryStream ms = new MemoryStream())
                    {
                        s.CopyTo(ms);
                        byte[] bytes = ms.ToArray();
                        GzipResourceCache[resourceName] = bytes;
                        return bytes;
                    }
                }
            }
        }

        private static byte[] DecompressGzip(byte[] gz)
        {
            using (MemoryStream input = new MemoryStream(gz))
            using (GZipStream gzip = new GZipStream(input, CompressionMode.Decompress))
            using (MemoryStream output = new MemoryStream())
            {
                gzip.CopyTo(output);
                return output.ToArray();
            }
        }

        private static byte[] GetSystemFontBytes(string fontFile)
        {
            lock (FontCacheLock)
            {
                byte[] cached;
                if (FontCache.TryGetValue(fontFile, out cached)) return cached;
                string fullPath = Path.Combine(WinFontsDir, fontFile);
                if (!File.Exists(fullPath))
                {
                    FontCache[fontFile] = null;
                    return null;
                }
                byte[] bytes = File.ReadAllBytes(fullPath);
                FontCache[fontFile] = bytes;
                return bytes;
            }
        }

        // ================= STREAMING DE PDF COM RANGE 206 =================
        private static void ServePdfStream(NetworkStream stream, HttpReq req, string rawPath, string downloadName, bool asAttachment)
        {
            string fullPath = NormalizeUserPath(rawPath);
            if (string.IsNullOrEmpty(fullPath) || !fullPath.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
            {
                SendJson(stream, 400, "Bad Request", new Dictionary<string, object> { { "error", "Informe um arquivo com extensão .pdf válido." } });
                return;
            }
            if (!File.Exists(fullPath))
            {
                SendJson(stream, 404, "Not Found", new Dictionary<string, object> { { "error", "Arquivo PDF não encontrado." } });
                return;
            }

            FileInfo fi = new FileInfo(fullPath);
            long totalSize = fi.Length;
            string rangeHeader;
            req.Headers.TryGetValue("range", out rangeHeader);

            StringBuilder headers = new StringBuilder();
            string dispHeader = "";
            if (!string.IsNullOrEmpty(downloadName))
            {
                string ascii = Regex.Replace(downloadName, @"[^\x20-\x7E]", "_").Replace("\"", "");
                string dispType = asAttachment ? "attachment" : "inline";
                dispHeader = "Content-Disposition: " + dispType + "; filename=\"" + ascii + "\"; filename*=UTF-8''" + Uri.EscapeDataString(downloadName) + "\r\n";
            }

            long start = 0;
            long end = totalSize - 1;
            bool isPartial = false;

            if (!string.IsNullOrEmpty(rangeHeader) && !asAttachment)
            {
                Match m = Regex.Match(rangeHeader, @"bytes=(\d*)-(\d*)");
                if (m.Success)
                {
                    if (!string.IsNullOrEmpty(m.Groups[1].Value)) start = long.Parse(m.Groups[1].Value);
                    if (!string.IsNullOrEmpty(m.Groups[2].Value)) end = Math.Min(long.Parse(m.Groups[2].Value), totalSize - 1);
                    if (start >= totalSize || end >= totalSize || start > end)
                    {
                        byte[] errHdr = Encoding.ASCII.GetBytes("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + totalSize + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                        stream.Write(errHdr, 0, errHdr.Length);
                        return;
                    }
                    isPartial = true;
                }
            }

            long contentLen = (end - start) + 1;
            if (isPartial)
            {
                headers.Append("HTTP/1.1 206 Partial Content\r\n");
                headers.Append("Content-Range: bytes ").Append(start).Append('-').Append(end).Append('/').Append(totalSize).Append("\r\n");
            }
            else
            {
                headers.Append("HTTP/1.1 200 OK\r\n");
            }
            headers.Append("Accept-Ranges: bytes\r\n");
            headers.Append("Content-Type: application/pdf\r\n");
            headers.Append("Content-Length: ").Append(contentLen).Append("\r\n");
            headers.Append("Cache-Control: no-store\r\n");
            headers.Append(dispHeader);
            headers.Append("Connection: close\r\n\r\n");

            byte[] hdrBytes = Encoding.ASCII.GetBytes(headers.ToString());
            stream.Write(hdrBytes, 0, hdrBytes.Length);

            using (FileStream fs = new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            {
                fs.Seek(start, SeekOrigin.Begin);
                byte[] buf = new byte[65536];
                long remaining = contentLen;
                while (remaining > 0)
                {
                    int toRead = (int)Math.Min(buf.Length, remaining);
                    int read = fs.Read(buf, 0, toRead);
                    if (read <= 0) break;
                    stream.Write(buf, 0, read);
                    remaining -= read;
                }
            }
        }

        // ================= TRADUÇÃO COM CACHE LRU =================
        private static string CleanPdfText(string text)
        {
            if (string.IsNullOrEmpty(text)) return "";
            string s = text.Replace("\r\n", "\n");
            s = Regex.Replace(s, @"([\p{L}\d])-\s*\n\s*([\p{L}\d])", "$1$2");
            s = Regex.Replace(s, @"([^\n])\n(?!\n)", "$1 ");
            s = Regex.Replace(s, @"[ \t]+", " ");
            return s.Trim();
        }

        private static TranslationResult CacheGet(string key)
        {
            lock (CacheLock)
            {
                LinkedListNode<CacheEntry> node;
                if (!CacheMap.TryGetValue(key, out node)) return null;
                CacheList.Remove(node);
                CacheList.AddFirst(node);
                return node.Value.Value;
            }
        }

        private static void CacheSet(string key, TranslationResult value)
        {
            lock (CacheLock)
            {
                LinkedListNode<CacheEntry> existing;
                if (CacheMap.TryGetValue(key, out existing))
                {
                    existing.Value.Value = value;
                    CacheList.Remove(existing);
                    CacheList.AddFirst(existing);
                    return;
                }
                if (CacheMap.Count >= MaxCacheEntries)
                {
                    LinkedListNode<CacheEntry> oldest = CacheList.Last;
                    if (oldest != null)
                    {
                        CacheMap.Remove(oldest.Value.Key);
                        CacheList.RemoveLast();
                    }
                }
                LinkedListNode<CacheEntry> node = new LinkedListNode<CacheEntry>(new CacheEntry(key, value));
                CacheList.AddFirst(node);
                CacheMap[key] = node;
            }
        }

        private static TranslationResult TranslateFullText(string rawText, string targetLang, string sourceLang)
        {
            string cleaned = CleanPdfText(rawText);
            if (string.IsNullOrEmpty(cleaned)) return new TranslationResult("", "auto");

            if (cleaned.Length <= 1500)
            {
                return TranslateSingleChunk(cleaned, targetLang, sourceLang);
            }

            List<string> chunks = new List<string>();
            string[] pieces = Regex.Split(cleaned, @"\n+");
            string current = "";

            for (int i = 0; i < pieces.Length; i++)
            {
                string piece = pieces[i];
                if (piece.Length > 1400)
                {
                    if (!string.IsNullOrEmpty(current)) { chunks.Add(current.Trim()); current = ""; }
                    MatchCollection subs = Regex.Matches(piece, @"[^.!?]+[.!?]*\s*");
                    string subBuf = "";
                    for (int j = 0; j < subs.Count; j++)
                    {
                        string s = subs[j].Value;
                        if ((subBuf.Length + s.Length) > 1400 && subBuf.Length > 0)
                        {
                            chunks.Add(subBuf.Trim());
                            subBuf = s;
                        }
                        else
                        {
                            subBuf += s;
                        }
                    }
                    if (!string.IsNullOrEmpty(subBuf.Trim())) chunks.Add(subBuf.Trim());
                }
                else if ((current.Length + piece.Length) > 1400 && current.Length > 0)
                {
                    chunks.Add(current.Trim());
                    current = piece;
                }
                else
                {
                    current = current.Length > 0 ? current + "\n" + piece : piece;
                }
            }
            if (!string.IsNullOrEmpty(current.Trim())) chunks.Add(current.Trim());

            StringBuilder combined = new StringBuilder();
            string detected = sourceLang;
            for (int i = 0; i < chunks.Count; i++)
            {
                TranslationResult r = TranslateSingleChunk(chunks[i], targetLang, sourceLang);
                if (!string.IsNullOrEmpty(r.DetectedLang) && r.DetectedLang != "auto") detected = r.DetectedLang;
                if (combined.Length > 0) combined.Append("\n\n");
                combined.Append(r.Translated);
            }
            return new TranslationResult(combined.ToString(), detected);
        }

        private static TranslationResult TranslateSingleChunk(string text, string targetLang, string sourceLang)
        {
            string cacheKey = sourceLang + "|" + targetLang + "|" + text;
            TranslationResult cached = CacheGet(cacheKey);
            if (cached != null) return cached;

            // Tentativa 1: dict-chrome-ex GET (rápido)
            if (text.Length <= 1600)
            {
                try
                {
                    string url = "https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl="
                        + Uri.EscapeDataString(sourceLang)
                        + "&tl=" + Uri.EscapeDataString(targetLang)
                        + "&dt=t&q=" + Uri.EscapeDataString(text);
                    HttpResponseMessage resp = httpClient.GetAsync(url).GetAwaiter().GetResult();
                    if (resp.IsSuccessStatusCode)
                    {
                        string raw = resp.Content.ReadAsStringAsync().GetAwaiter().GetResult();
                        TranslationResult parsed = ParseGooglePayload(raw);
                        CacheSet(cacheKey, parsed);
                        return parsed;
                    }
                }
                catch { }
            }

            // Tentativa 2: gtx POST (fallback para trechos maiores)
            FormUrlEncodedContent content = new FormUrlEncodedContent(new[]
            {
                new KeyValuePair<string, string>("client", "gtx"),
                new KeyValuePair<string, string>("sl", sourceLang),
                new KeyValuePair<string, string>("tl", targetLang),
                new KeyValuePair<string, string>("dt", "t"),
                new KeyValuePair<string, string>("q", text)
            });
            HttpResponseMessage postResp = httpClient.PostAsync("https://translate.googleapis.com/translate_a/single", content).GetAwaiter().GetResult();
            if (!postResp.IsSuccessStatusCode)
            {
                throw new Exception("Serviço de tradução retornou HTTP " + (int)postResp.StatusCode);
            }
            string postRaw = postResp.Content.ReadAsStringAsync().GetAwaiter().GetResult();
            TranslationResult postParsed = ParseGooglePayload(postRaw);
            CacheSet(cacheKey, postParsed);
            return postParsed;
        }

        private static TranslationResult ParseGooglePayload(string raw)
        {
            object obj = CreateSerializer().DeserializeObject(raw);
            object[] top = obj as object[];
            if (top == null || top.Length == 0)
            {
                throw new Exception("Formato inesperado do serviço de tradução.");
            }
            object[] segments = top[0] as object[];
            if (segments == null)
            {
                throw new Exception("Resposta de tradução sem segmentos.");
            }
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < segments.Length; i++)
            {
                object[] pair = segments[i] as object[];
                if (pair != null && pair.Length > 0 && pair[0] != null)
                {
                    sb.Append(pair[0].ToString());
                }
            }
            string detected = (top.Length > 2 && top[2] != null) ? top[2].ToString() : "auto";
            return new TranslationResult(sb.ToString(), detected);
        }

        // ================= PARSER HTTP/1.1 =================
        private static HttpReq ReadHttpRequest(NetworkStream stream)
        {
            MemoryStream headerBuf = new MemoryStream();
            byte[] one = new byte[1];
            int matchState = 0;
            while (headerBuf.Length < 65536)
            {
                int r = stream.Read(one, 0, 1);
                if (r <= 0) return null;
                byte b = one[0];
                headerBuf.WriteByte(b);
                if (b == '\r' && (matchState == 0 || matchState == 2)) matchState++;
                else if (b == '\n' && (matchState == 1 || matchState == 3)) matchState++;
                else if (b == '\r') matchState = 1;
                else matchState = 0;

                if (matchState == 4) break;
            }
            if (matchState != 4) return null;

            string headerText = Encoding.ASCII.GetString(headerBuf.ToArray());
            string[] lines = headerText.Split(new[] { "\r\n" }, StringSplitOptions.None);
            if (lines.Length == 0 || string.IsNullOrEmpty(lines[0])) return null;

            string[] reqLine = lines[0].Split(' ');
            if (reqLine.Length < 2) return null;

            HttpReq req = new HttpReq();
            req.Method = reqLine[0].Trim().ToUpperInvariant();
            req.Path = reqLine[1].Trim();
            req.Headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

            for (int i = 1; i < lines.Length; i++)
            {
                string line = lines[i];
                if (string.IsNullOrEmpty(line)) break;
                int colon = line.IndexOf(':');
                if (colon > 0)
                {
                    string key = line.Substring(0, colon).Trim();
                    string val = line.Substring(colon + 1).Trim();
                    req.Headers[key] = val;
                }
            }

            string transferEnc;
            req.Headers.TryGetValue("transfer-encoding", out transferEnc);
            if (!string.IsNullOrEmpty(transferEnc) && transferEnc.IndexOf("chunked", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                req.Body = ReadChunkedBody(stream);
            }
            else
            {
                string clStr;
                long contentLen = 0;
                if (req.Headers.TryGetValue("content-length", out clStr))
                {
                    long.TryParse(clStr, out contentLen);
                }
                if (contentLen > MaxBodyBytes)
                {
                    throw new Exception("Corpo da requisição excedeu o limite máximo.");
                }
                if (contentLen > 0)
                {
                    byte[] body = new byte[contentLen];
                    int offset = 0;
                    while (offset < contentLen)
                    {
                        int toRead = (int)Math.Min(65536, contentLen - offset);
                        int read = stream.Read(body, offset, toRead);
                        if (read <= 0) break;
                        offset += read;
                    }
                    if (offset < contentLen)
                    {
                        Array.Resize(ref body, offset);
                    }
                    req.Body = body;
                }
                else
                {
                    req.Body = new byte[0];
                }
            }

            return req;
        }

        private static byte[] ReadChunkedBody(NetworkStream stream)
        {
            using (MemoryStream outMs = new MemoryStream())
            {
                while (true)
                {
                    string sizeLine = ReadAsciiLine(stream);
                    if (sizeLine == null) break;
                    int semi = sizeLine.IndexOf(';');
                    if (semi >= 0) sizeLine = sizeLine.Substring(0, semi);
                    int chunkSize;
                    if (!int.TryParse(sizeLine.Trim(), System.Globalization.NumberStyles.HexNumber, null, out chunkSize) || chunkSize <= 0)
                    {
                        // Consome linha final CRLF
                        ReadAsciiLine(stream);
                        break;
                    }
                    if (outMs.Length + chunkSize > MaxBodyBytes) throw new Exception("Corpo chunked excedeu o limite.");
                    byte[] buf = new byte[Math.Min(65536, chunkSize)];
                    int rem = chunkSize;
                    while (rem > 0)
                    {
                        int r = stream.Read(buf, 0, Math.Min(buf.Length, rem));
                        if (r <= 0) break;
                        outMs.Write(buf, 0, r);
                        rem -= r;
                    }
                    ReadAsciiLine(stream);
                }
                return outMs.ToArray();
            }
        }

        private static string ReadAsciiLine(NetworkStream stream)
        {
            MemoryStream ms = new MemoryStream();
            byte[] one = new byte[1];
            while (ms.Length < 4096)
            {
                int r = stream.Read(one, 0, 1);
                if (r <= 0) return null;
                if (one[0] == '\n') break;
                if (one[0] != '\r') ms.WriteByte(one[0]);
            }
            return Encoding.ASCII.GetString(ms.ToArray());
        }

        private static void SendJson(NetworkStream stream, int code, string reason, object payload)
        {
            string json = CreateSerializer().Serialize(payload);
            byte[] bytes = Encoding.UTF8.GetBytes(json);
            SendBytes(stream, code, reason, "application/json; charset=utf-8", bytes, "no-store", null);
        }

        private static void SendBytes(NetworkStream stream, int code, string reason, string contentType, byte[] body, string cacheControl, Dictionary<string, string> extraHeaders)
        {
            StringBuilder sb = new StringBuilder();
            sb.Append("HTTP/1.1 ").Append(code).Append(' ').Append(reason).Append("\r\n");
            sb.Append("Content-Type: ").Append(contentType).Append("\r\n");
            sb.Append("Content-Length: ").Append(body.Length).Append("\r\n");
            if (!string.IsNullOrEmpty(cacheControl))
            {
                sb.Append("Cache-Control: ").Append(cacheControl).Append("\r\n");
            }
            if (extraHeaders != null)
            {
                foreach (KeyValuePair<string, string> kv in extraHeaders)
                {
                    sb.Append(kv.Key).Append(": ").Append(kv.Value).Append("\r\n");
                }
            }
            sb.Append("Connection: close\r\n\r\n");
            byte[] hdr = Encoding.ASCII.GetBytes(sb.ToString());
            stream.Write(hdr, 0, hdr.Length);
            if (body.Length > 0) stream.Write(body, 0, body.Length);
        }

        // ================= UTILITÁRIOS =================
        private static JavaScriptSerializer CreateSerializer()
        {
            JavaScriptSerializer ser = new JavaScriptSerializer();
            ser.MaxJsonLength = int.MaxValue;
            return ser;
        }

        private static Dictionary<string, object> ParseJsonObject(byte[] body)
        {
            if (body == null || body.Length == 0) return new Dictionary<string, object>();
            try
            {
                string raw = Encoding.UTF8.GetString(body);
                Dictionary<string, object> dict = CreateSerializer().Deserialize<Dictionary<string, object>>(raw);
                return dict ?? new Dictionary<string, object>();
            }
            catch
            {
                return new Dictionary<string, object>();
            }
        }

        private static Dictionary<string, string> ParseQueryString(string query)
        {
            Dictionary<string, string> map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            if (string.IsNullOrEmpty(query)) return map;
            string[] pairs = query.Split('&');
            for (int i = 0; i < pairs.Length; i++)
            {
                string pair = pairs[i];
                if (string.IsNullOrEmpty(pair)) continue;
                int eq = pair.IndexOf('=');
                if (eq >= 0)
                {
                    string k = Uri.UnescapeDataString(pair.Substring(0, eq).Replace('+', ' '));
                    string v = Uri.UnescapeDataString(pair.Substring(eq + 1).Replace('+', ' '));
                    map[k] = v;
                }
            }
            return map;
        }

        private static string GetQueryValue(Dictionary<string, string> map, string key)
        {
            string val;
            return map.TryGetValue(key, out val) ? val : "";
        }

        private static string GetString(Dictionary<string, object> dict, string key)
        {
            object val;
            if (dict != null && dict.TryGetValue(key, out val) && val != null)
            {
                return val.ToString();
            }
            return "";
        }

        private static bool GetBool(Dictionary<string, object> dict, string key)
        {
            object val;
            if (dict != null && dict.TryGetValue(key, out val) && val != null)
            {
                bool b;
                if (val is bool) return (bool)val;
                if (bool.TryParse(val.ToString(), out b)) return b;
            }
            return false;
        }

        private static int GetInt(Dictionary<string, object> dict, string key, int fallback)
        {
            object val;
            if (dict != null && dict.TryGetValue(key, out val) && val != null)
            {
                int n;
                if (int.TryParse(val.ToString(), out n)) return n;
            }
            return fallback;
        }

        private static long ToUnixMilliseconds(DateTime utc)
        {
            DateTime epoch = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc);
            return (long)(utc - epoch).TotalMilliseconds;
        }

        private static string SafeFilename(string name)
        {
            string s = Regex.Replace(name ?? "", @"[\\/:*?""<>|\r\n]", " ");
            s = Regex.Replace(s, @"\s+", " ").Trim();
            if (s.Length > 90) s = s.Substring(0, 90).Trim();
            return string.IsNullOrEmpty(s) ? "traducao" : s;
        }

        private static string NormalizeUserPath(string inputPath)
        {
            string cleaned = (inputPath ?? "").Trim();
            if ((cleaned.StartsWith("\"") && cleaned.EndsWith("\"")) || (cleaned.StartsWith("'") && cleaned.EndsWith("'")))
            {
                if (cleaned.Length >= 2) cleaned = cleaned.Substring(1, cleaned.Length - 2).Trim();
            }
            if (string.IsNullOrEmpty(cleaned)) return "";
            try
            {
                if (!Path.IsPathRooted(cleaned))
                {
                    string inBase = Path.GetFullPath(Path.Combine(baseDir, cleaned));
                    if (File.Exists(inBase) || Directory.Exists(inBase)) return inBase;
                    DirectoryInfo parent = Directory.GetParent(baseDir.TrimEnd(Path.DirectorySeparatorChar));
                    if (parent != null)
                    {
                        string inParent = Path.GetFullPath(Path.Combine(parent.FullName, cleaned));
                        if (File.Exists(inParent) || Directory.Exists(inParent)) return inParent;
                    }
                    return inBase;
                }
                return Path.GetFullPath(cleaned);
            }
            catch
            {
                return cleaned;
            }
        }

        // ================= TRAY ICON & JANELA DO APP =================
        private static Icon BuildProgramIcon()
        {
            using (Bitmap bmp = new Bitmap(32, 32))
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.Clear(Color.Transparent);
                using (SolidBrush bg = new SolidBrush(Color.FromArgb(37, 99, 235)))
                using (GraphicsPath path = RoundedRect(new Rectangle(1, 1, 30, 30), 7))
                {
                    g.FillPath(bg, path);
                }
                using (Font f = new Font("Segoe UI", 9.5f, FontStyle.Bold, GraphicsUnit.Point))
                using (StringFormat sf = new StringFormat())
                {
                    sf.Alignment = StringAlignment.Center;
                    sf.LineAlignment = StringAlignment.Center;
                    g.DrawString("PDF", f, Brushes.White, new RectangleF(0, 1, 32, 31), sf);
                }
                IntPtr hIcon = bmp.GetHicon();
                return Icon.FromHandle(hIcon);
            }
        }

        private static GraphicsPath RoundedRect(Rectangle bounds, int radius)
        {
            int d = radius * 2;
            GraphicsPath path = new GraphicsPath();
            path.AddArc(bounds.X, bounds.Y, d, d, 180, 90);
            path.AddArc(bounds.Right - d, bounds.Y, d, d, 270, 90);
            path.AddArc(bounds.Right - d, bounds.Bottom - d, d, d, 0, 90);
            path.AddArc(bounds.X, bounds.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }

        private static void SetupTrayIcon()
        {
            ContextMenuStrip menu = new ContextMenuStrip();

            ToolStripMenuItem openAppItem = new ToolStripMenuItem("Abrir PDF Studio");
            openAppItem.Font = new Font(openAppItem.Font, FontStyle.Bold);
            openAppItem.Click += delegate { OpenAppWindow("http://127.0.0.1:" + activePort, true); };

            ToolStripMenuItem openTabItem = new ToolStripMenuItem("Abrir em aba do navegador");
            openTabItem.Click += delegate { OpenAppWindow("http://127.0.0.1:" + activePort, false); };

            ToolStripMenuItem openSalvosItem = new ToolStripMenuItem("Abrir pasta Salvos");
            openSalvosItem.Click += delegate
            {
                try
                {
                    if (!Directory.Exists(saveDir)) Directory.CreateDirectory(saveDir);
                    Process.Start("explorer.exe", "\"" + saveDir + "\"");
                }
                catch { }
            };

            ToolStripMenuItem exitItem = new ToolStripMenuItem("Sair");
            exitItem.Click += delegate { Application.Exit(); };

            menu.Items.Add(openAppItem);
            menu.Items.Add(openTabItem);
            menu.Items.Add(openSalvosItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(exitItem);

            trayIcon = new NotifyIcon();
            trayIcon.Icon = BuildProgramIcon();
            trayIcon.Text = "PDF Studio — Tradutor & Leitor PDF";
            trayIcon.ContextMenuStrip = menu;
            trayIcon.Visible = true;
            trayIcon.DoubleClick += delegate { OpenAppWindow("http://127.0.0.1:" + activePort, true); };
        }

        private static void OpenAppWindow(string url, bool appMode)
        {
            try
            {
                if (appMode)
                {
                    string[] candidates = new[]
                    {
                        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft\\Edge\\Application\\msedge.exe"),
                        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft\\Edge\\Application\\msedge.exe")
                    };
                    for (int i = 0; i < candidates.Length; i++)
                    {
                        if (File.Exists(candidates[i]))
                        {
                            ProcessStartInfo psi = new ProcessStartInfo(candidates[i], "--app=" + url + " --window-size=1320,860");
                            psi.UseShellExecute = false;
                            Process.Start(psi);
                            return;
                        }
                    }
                    // Tenta pelo PATH do Windows
                    try
                    {
                        ProcessStartInfo psiPath = new ProcessStartInfo("msedge.exe", "--app=" + url + " --window-size=1320,860");
                        psiPath.UseShellExecute = true;
                        Process.Start(psiPath);
                        return;
                    }
                    catch { }
                }

                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
            }
            catch { }
        }

        private static void ShutdownResources()
        {
            isRunning = false;
            try { if (listener != null) listener.Stop(); } catch { }
            try
            {
                if (trayIcon != null)
                {
                    trayIcon.Visible = false;
                    trayIcon.Dispose();
                    trayIcon = null;
                }
            }
            catch { }
            try { if (httpClient != null) httpClient.Dispose(); } catch { }
            try { if (uiInvoker != null) uiInvoker.Dispose(); } catch { }
            try { if (appMutex != null) appMutex.Dispose(); } catch { }
            try { if (File.Exists(PortFilePath)) File.Delete(PortFilePath); } catch { }
        }

        private sealed class ResourceInfo
        {
            public readonly string ResourceName;
            public readonly string ContentType;
            public readonly string CacheControl;
            public ResourceInfo(string name, string contentType, string cacheControl)
            {
                ResourceName = name;
                ContentType = contentType;
                CacheControl = cacheControl;
            }
        }

        private sealed class HttpReq
        {
            public string Method;
            public string Path;
            public Dictionary<string, string> Headers;
            public byte[] Body;
        }

        private sealed class TranslationResult
        {
            public readonly string Translated;
            public readonly string DetectedLang;
            public TranslationResult(string translated, string detectedLang)
            {
                Translated = translated;
                DetectedLang = detectedLang;
            }
        }

        private sealed class CacheEntry
        {
            public readonly string Key;
            public TranslationResult Value;
            public CacheEntry(string key, TranslationResult value)
            {
                Key = key;
                Value = value;
            }
        }
    }
}
