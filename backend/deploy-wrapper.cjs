// Wrapper de deploy (alwaysdata): a hospedagem entrega o caminho completo
// (ex.: /helpdesk/sessions), então a API é montada sob o prefixo do site.
// Uso: BASE_PATH=/helpdesk node deploy-wrapper.cjs
const express = require('express');
const { app } = require('./dist/src/app.js');

const prefix = process.env.BASE_PATH || '/helpdesk';
const port = Number(process.env.PORT || 3333);

const outer = express();
outer.use(prefix, app);
outer.listen(port, () => {
  console.log(`HelpDesk API ouvindo na porta ${port} sob o prefixo ${prefix}`);
});
