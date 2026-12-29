# Arcanjo Barbearia

Site estático em Astro. Requer Node 20 ou mais novo.

- `npm install`, depois `npm run dev` (http://localhost:4321).
- `npm run build` gera `dist/`. `npm run preview` abre o resultado em http://localhost:4322 e, com ele aberto, `npm test` confere preços, horários, links, telas e filme no Chrome.

- `node testes/celular.mjs` testa por toque em 360, 375, 390 e 430px. `MOTOR=webkit` usa o motor do Safari (`npx playwright-core install webkit`).
- `node testes/modelos.mjs` confere o vídeo dos cortes e o layout em 10 larguras, de 320 a 1920px. `PARTE=0` e `PARTE=1` dividem o trabalho em dois processos.

## Onde mexer
- Preços, horários, contatos e fotos da galeria: `src/data/negocio.ts`. Ao mudar preço, atualize também a tabela de conferência em `testes/site.mjs`. Os textos da seção de horários ficam em `src/components/Horarios.astro`.
- Cores e fontes: topo de `src/styles/site.css`.
- Marca oficial, extraída do vídeo do cliente: arquivos em `public/marca`, posições em `src/data/marca.json`. Não redesenhar.
- O vídeo original do cliente (`fonte/marca/logo-animada-original.mp4`) fica fora do Git.
- Para refazer a marca: `fonte/marca/reconstruir.py` (tira a imagem limpa do vídeo) e depois `fonte/marca/camadas.py` (camadas transparentes e luz). Copie o `medidas.json` gerado para `src/data/marca.json`.
- Seleção de serviços: regras em `src/data/selecao.ts`, barra em `Pedido.astro`, mensagem em `mensagemPedido` (`src/data/negocio.ts`). Avulsos somam; combo não soma com serviço que já inclui.
- Abertura: `src/scripts/abertura.ts` (duração) e fim de `src/styles/site.css`. Aparece uma vez por visita; "Ativar movimento" repete.
- Vídeo dos cortes: `Modelos.astro` e `src/scripts/modelos.ts`. `public/midia/modelos.mp4` é o arquivo original do cliente, sem conversão; `modelos.webp` é o primeiro quadro, usado com o movimento pausado e na emenda do laço.
- Vídeos e fotos de banco: arquivos em `fonte/videos` (fora do Git), processados por `fonte/preparar-midia.sh` com FFmpeg.

## Vercel
Framework Astro, sem ajustes. O endereço de produção da Vercel é usado automaticamente. Quando houver domínio próprio, crie a variável `SITE_URL` (ex.: `https://exemplo.com.br`).

## Mídia
Vídeos do Mixkit, licença gratuita (https://mixkit.co/license/). Números dos clipes nos nomes dos arquivos. São ilustrativos, não registros da barbearia. A exceção é `modelos.mp4`, com modelos reais da casa e uso autorizado pelos responsáveis, segundo o contratante.
