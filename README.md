# PDF Studio — Leitor & Tradutor PDF Vetorial

Aplicativo portátil para Windows para **ler, traduzir em tempo real (estilo Google Lens) e ouvir artigos/documentos PDF** mantendo imagens, gráficos, tabelas e layout original — com exportação real em **PDF vetorial leve e texto selecionável**.

## Principais Recursos

- **Portátil e sem precisar de administrador**: basta abrir o `PDF_Studio.exe` (~1 MB) — **sem Node.js**, **sem instalação** e **sem janela preta de CMD/PowerShell** (fica discretamente na bandeja do sistema ao lado do relógio).
- **Tradução no próprio layout do PDF**: preserva figuras, logotipos e tabelas intactos, traduzindo apenas o texto para português (com alternância `Traduzido | Original`).
- **Tradução simples lado a lado**: leitura limpa sincronizada com o PDF, clique em qualquer frase ou bloco para pular o áudio e destaque em tempo real.
- **Filtro de texto oculto**: detecta e descarta automaticamente rascunhos/textos escondidos atrás de máscaras de recorte (`FormXObject`, `beginGroup` e `Tr=3`), comuns em artigos científicos MDPI/IEEE.
- **Exportação vetorial leve (`⬇ Baixar` e `💾 Salvar`)**: usa `pdf-lib` + `fontkit` para substituir o texto com fontes equivalentes do Windows (Palatino, Times, Georgia, Calibri ou Arial), mantendo fundo branco padrão e execução **em segundo plano** (você continua usando o app enquanto a barra de progresso avança).
- **Leitura em voz alta contínua**: suporte às vozes neurais do Microsoft Edge (`⚙`), controle de velocidade, virada de página automática e atalhos (`Espaço`, `Esc`, `←` / `→`).
- **Modo Texto**: digite livremente (traduz ao clicar em `Traduzir` ou `Ctrl+Enter`) ou cole com `Ctrl+V` para traduzir automaticamente.
- **Temas e acessibilidade**: Claro, Escuro, Sépia, Alto Contraste, ajuste de tamanho da fonte (`A−` / `A+`) e cores personalizadas.

## Como Usar (Usuário Final)

1. Baixe `PDF_Studio.exe` na aba **Releases** do GitHub.
2. Dê dois cliques em `PDF_Studio.exe` (não precisa de permissão de administrador).
3. O app abre direto em uma janela própria do Microsoft Edge (com ícone azul **PDF** na bandeja do sistema).
4. Cole ou digite o caminho completo de um `.pdf` (abre automaticamente), clique em **📂 Procurar** ou arraste o PDF para a janela.

> **Dica:** para encerrar, clique com o botão direito no ícone **PDF** perto do relógio e escolha **Sair** (ou clique em **`⚙` → `Encerrar PDF Studio`**).

## Como Compilar o `PDF_Studio.exe`

O projeto usa o compilador C# nativo do próprio Windows (`.NET Framework 4.x`, já incluso no Windows 10/11), sem precisar baixar Visual Studio ou SDKs pesados:

- Dê dois cliques em **`Compilar_EXE.bat`** (ou rode `powershell -ExecutionPolicy Bypass -File build_exe.ps1`).
- O executável final será gerado em `dist\PDF_Studio.exe` com todos os scripts compactados em GZip embutidos.

## Modo Desenvolvimento (Node.js)

Caso prefira rodar diretamente via Node.js para editar a interface:

```bash
node server.js --open
```

Ou dê dois cliques em `Iniciar_Tradutor_PDF.bat`.

## Estrutura do Projeto

- `src/PdfStudioHost.cs` — Host Windows nativo (WinForms + servidor HTTP loopback + bandeja do sistema + cache LRU de tradução).
- `index.html`, `style.css`, `app.js` — Interface web local (split-view PDF Lens + tradução simples + leitura em voz alta + exportação vetorial).
- `vendor/` — Bibliotecas embutidas localmente (`pdf.js`, `pdf-lib`, `fontkit`).
- `build_exe.ps1` / `Compilar_EXE.bat` — Geração automática do ícone `.ico` e compilação do `PDF_Studio.exe`.
- `server.js` / `Iniciar_Tradutor_PDF.bat` — Servidor alternativo em Node.js para desenvolvimento.

## Atalhos de Teclado

- `Espaço`: Ouvir / Pausar leitura
- `Esc`: Parar leitura ou fechar gaveta/menu aberto
- `←` / `→`: Página anterior / Próxima página
- `Ctrl+Enter` (modo Texto): Traduzir texto digitado

## Licença

Distribuído sob a licença **MIT**. Veja [LICENSE](LICENSE) para mais detalhes.
