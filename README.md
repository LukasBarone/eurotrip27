# Eurotrip 2027 — app offline

App de celular (PWA) com o roteiro, reservas, códigos e bilhetes da viagem. Depois de aberto uma vez com internet e instalado na tela de início, funciona **sem internet**.

## Como funciona

- **Roteiro e custos** vêm de `js/data.js` (gerado a partir de `Eurotrip_2027_Contexto_Completo.md`). Não há códigos nem dados pessoais nesse arquivo.
- **Códigos, notas, status e anexos** (prints de QR code, PDFs) são digitados/anexados **no próprio celular** e ficam salvos só nele (IndexedDB). Nada é enviado para servidor.
- **Backup** (aba Mais → Backup) exporta tudo num arquivo `.json` para mandar ao outro viajante, que importa no celular dele. A importação junta com o que já existe no aparelho (não apaga nada).
- **PDFs** abrem dentro do app (pdf.js em `vendor/pdfjs`, guardado offline). Tocar no bilhete amplia o QR code.
- **Pacote de bilhetes**: `privado/` (fora do Git) guarda o script que monta o pacote com bilhetes e códigos para importar no app.

## Telas

- **Hoje**: antes da viagem, contagem regressiva e pendências; durante a viagem, o dia atual com o próximo deslocamento destacado e onde dormir.
- **Roteiro**: os 24 dias, com trens, voos, check-in e check-out.
- **Passeios**: ingressos e o bate-volta a Hallstatt (separados da linha do tempo).
- **Custos**: total registrado, subtotais, itens não comprados e projeção (para 2 pessoas).
- **Mais**: documentos e contatos, pendências, informações úteis, backup, instalação.

## Testar no computador

```
node tools/serve.mjs
```

Abrir http://localhost:8642.

## Publicar uma nova versão

Ao alterar qualquer arquivo, aumente `VERSION` em `sw.js`; os celulares baixam a versão nova na próxima vez que abrirem o app com internet. Os dados digitados no celular são preservados.

## Ícones

`node tools/make-icons.mjs` gera os PNGs em `icons/`.
