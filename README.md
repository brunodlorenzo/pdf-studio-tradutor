# PDF Studio v1.0.1 — Leitor & Tradutor PDF Dinâmico (100% Web / HTML)

Aplicativo **100% HTML/CSS/JS** (sem instalação, sem `.exe`, sem servidor e sem bloqueios de administrador ou SmartScreen) para **ler, traduzir em tempo real (estilo Google Lens) e ouvir artigos/documentos PDF** mantendo imagens, gráficos, tabelas e layout original — com exportação real em **PDF vetorial leve e texto selecionável**.

## Acessar Online (GitHub Pages + PWA)

- **Link:** `https://brunodlorenzo.github.io/pdf-studio-tradutor/`
- **Instalar como aplicativo (opcional):** no Microsoft Edge ou Chrome, clique no ícone **"Instalar aplicativo"** na barra de endereço para abrir em janela própria com atalho na Área de Trabalho.
- **Privacidade total:** o arquivo PDF nunca é enviado para nenhum servidor — todo o processamento e a exportação vetorial acontecem 100% na memória do seu navegador (apenas o texto a traduzir consulta a API pública de tradução).

## Principais Recursos

- **Zero bloqueios em qualquer PC:** funciona no Windows, Mac, Linux e computadores corporativos (sem `.exe`, sem SmartScreen, sem Node.js e sem permissão de administrador).
- **Tradução no próprio layout do PDF (Google Lens otimizado):** preserva figuras, logotipos e bordas de tabela intactos enquanto substitui o texto em português no mesmo tamanho, posição e estilo (alternância `Traduzido | Original`).
- **Tradução Simples lado a lado:** leitura limpa sincronizada com o PDF, destaque bidirecional e clique em qualquer frase ou bloco para pular o áudio.
- **Filtro automático de texto oculto:** detecta e descarta rascunhos/textos escondidos atrás de máscaras de recorte (`FormXObject`, `beginGroup`/`endGroup` e `Tr=3`), comuns em artigos científicos MDPI/IEEE.
- **Fichamento & Marca-Texto (`🖍 Notas`):** selecione qualquer trecho na tradução para grifar com etiquetas de cor (*Objetivo*, *Metodologia*, *Resultado*, *Citação*, *Importante*) + nota rápida, salvando automaticamente no navegador com o número da página `(p. X)` e exportação completa em **`.md`**, **`.txt`**, **Word (`.doc`)** ou cópia rápida.
- **Extração rápida de imagens originais (`🖼 Imagens`):** extrai instantaneamente as figuras embutidas da página atual na resolução nativa (com prévia, cópia com 1 clique, download individual/em lote e opção `📄 Página inteira` em PNG de alta resolução para gráficos vetoriais).
- **Exportação vetorial ultraleve (`⬇ Baixar` e `💾 Salvar`):** usa `pdf-lib` (`StandardFonts`) para gerar PDFs reais, leves e selecionáveis com **fundo branco padrão**, rodando em segundo plano com barra de progresso não-bloqueante.
- **Salvos no navegador (`IndexedDB`):** guarde PDFs traduzidos e textos direto em `📁 Salvos`, com botões **Abrir PDF**, **⬇ Baixar**, **Abrir no Studio** e **Excluir**.
- **Leitura em voz alta contínua:** suporte às vozes neurais do Microsoft Edge (`⚙`), controle de velocidade, virada de página automática e atalhos.
- **Modo Texto:** digite livremente (traduz ao clicar em `Traduzir` ou `Ctrl+Enter`) ou cole com `Ctrl+V` para traduzir automaticamente.
- **Temas e acessibilidade:** Claro, Escuro, Sépia, Alto Contraste, ajuste de fonte (`A−` / `A+`) e cores personalizadas.

## Gerar Versão Portátil em Arquivo Único (`PDF_Studio.html`)

Se quiser levar o aplicativo inteiro em um único arquivo `.html` (pendrive, e-mail, WhatsApp) e abrir com dois cliques via `file://`:

- Dê dois cliques em **`Gerar_HTML_Portatil.bat`** (ou rode `powershell -ExecutionPolicy Bypass -File build_html.ps1`).
- O arquivo único será criado em `dist\PDF_Studio.html` (e copiado para a pasta acima).

## Estrutura do Projeto

- `index.html`, `style.css`, `app.js` — Aplicação principal 100% client-side.
- `manifest.json`, `sw.js`, `icon.svg` — Suporte a PWA (instalável no Edge/Chrome e cache offline da interface).
- `vendor/` — Bibliotecas embutidas localmente (`pdf.js`, `pdf.worker.js`, `pdf-lib`).
- `build_html.ps1` / `Gerar_HTML_Portatil.bat` — Empacotador opcional para gerar um único `PDF_Studio.html`.

## Atalhos de Teclado

- `Espaço`: Ouvir / Pausar leitura
- `Esc`: Parar leitura ou fechar gaveta/menu aberto
- `←` / `→`: Página anterior / Próxima página
- `Ctrl+Enter` (modo Texto): Traduzir texto digitado

## Licença

Distribuído sob a licença **MIT**. Veja [LICENSE](LICENSE) para mais detalhes.
