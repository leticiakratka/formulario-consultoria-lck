// ================================================
// GOOGLE APPS SCRIPT — Formulário Consultoria LCK
// ================================================
// ATENÇÃO: após colar este código, você precisa criar
// uma NOVA implantação (não editar a existente).
// Implantar > Gerenciar implantações > Nova implantação
// Tipo: App da Web
// Executar como: Eu (sua conta)
// Quem pode acessar: Qualquer pessoa
// Copie a nova URL e atualize no HTML
// ================================================

const SPREADSHEET_ID = '1AvTshUsUq0GcVkfsuWbMyxNysfUz3-tSL9Y56dcwJD0';
const SHEET_NAME = 'Respostas';
const WEBHOOK_URL = 'https://n8nwebhook.leticiakratka.shop/webhook/forms-html';

function doGet(e) {
  try {
    const p = e.parameter;

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      const header = [
        'Data/Hora', 'Nome', 'Email', 'Telefone', 'Instagram',
        'Profissão', 'Maior Dor', 'Situação Atual',
        'Faixa de Renda', 'Autonomia de Decisão',
        'UTM Source', 'UTM Medium', 'UTM Campaign', 'UTM Content',
        'UTM Term', 'fbclid', 'gclid'
      ];
      sheet.appendRow(header);
      const headerRange = sheet.getRange(1, 1, 1, header.length);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#b09a6b');
      headerRange.setFontColor('#ffffff');
    }

    const dados = {
      data:         p.data         || new Date().toLocaleString('pt-BR'),
      nome:         p.nome         || '',
      email:        p.email        || '',
      telefone:     p.telefone     || '',
      instagram:    p.instagram    || '',
      profissao:    p.profissao    || '',
      dor:          p.dor          || '',
      situacao:     p.situacao     || '',
      renda:        p.renda        || '',
      autonomia:    p.autonomia    || '',
      utm_source:   p.utm_source   || '',
      utm_medium:   p.utm_medium   || '',
      utm_campaign: p.utm_campaign || '',
      utm_content:  p.utm_content  || '',
      utm_term:     p.utm_term     || '',
      fbclid:       p.fbclid       || '',
      gclid:        p.gclid        || ''
    };

    sheet.appendRow(Object.values(dados));

    dispararWebhook(dados);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function dispararWebhook(dados) {
  try {
    Logger.log('Disparando webhook para: ' + WEBHOOK_URL);
    Logger.log('Payload: ' + JSON.stringify(dados));

    const response = UrlFetchApp.fetch(WEBHOOK_URL, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(dados),
      muteHttpExceptions: true
    });

    const code = response.getResponseCode();
    const body = response.getContentText();
    Logger.log('Webhook respondeu ' + code + ': ' + body);

    if (code < 200 || code >= 300) {
      Logger.log('⚠️ Webhook retornou status NÃO-OK: ' + code);
    }
  } catch (err) {
    Logger.log('❌ Erro ao chamar webhook: ' + err.toString());
  }
}

// Teste manual — selecione esta função e clique em Executar
function testar() {
  const fakeEvent = {
    parameter: {
      data: '27/04/2026 10:00:00',
      nome: 'Ana Luiza Teste',
      email: 'ana@teste.com',
      telefone: '(61) 99999-9999',
      instagram: '@analuiza',
      profissao: 'Médica autônoma',
      dor: 'Ganho bem mas não sobra nada',
      situacao: 'gasta-tudo',
      renda: 'De R$ 7.000 a R$ 12.000',
      autonomia: 'Tenho total autonomia',
      utm_source: 'instagram',
      utm_medium: 'stories',
      utm_campaign: 'consultoria-abril',
      utm_content: 'link-bio',
      utm_term: 'consultoria-financeira',
      fbclid: 'IwAR0fakeFbclidParaTeste',
      gclid: 'CjwKCAjwfakeGclid'
    }
  };
  const resultado = doGet(fakeEvent);
  Logger.log(resultado.getContent());
}
