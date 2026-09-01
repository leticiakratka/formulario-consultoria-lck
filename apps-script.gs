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

const SPREADSHEET_ID = '1udmviB74nlhtgWT7G9aSqwY593OQ7hYJEBLlhB3ZMl4';
const SHEET_NAME = 'novas respostas';
const WEBHOOK_URL = 'https://n8nwebhook.leticiakratka.shop/webhook/forms-html';

// CRM de Leads (Supabase Edge Function). O lead entra direto no CRM além de ir
// pra planilha e pro n8n. O segredo NÃO fica aqui (repo público): é lido das
// Script Properties (Configurações do projeto → Propriedades do script →
// CRM_INGEST_SECRET). Sem o segredo setado, a chamada é pulada sem erro.
const CRM_URL = 'https://ajpgrcsoshczqymrzonb.supabase.co/functions/v1/ingest-lead';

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

    // Manda o lead pro CRM de Leads (ingestão) — independente do n8n.
    dispararCRM(dados);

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

// Manda o lead pro CRM de Leads (Edge Function `ingest-lead`). O CRM casa por
// email/telefone (cria ou enriquece) e coloca no funil completo. Segredo lido das
// Script Properties — se não estiver setado, pula sem erro.
function dispararCRM(dados) {
  try {
    const secret = PropertiesService.getScriptProperties().getProperty('CRM_INGEST_SECRET');
    if (!secret) {
      Logger.log('CRM_INGEST_SECRET não configurado nas Script Properties — pulando CRM.');
      return;
    }

    const payload = {
      fonte_raw: 'form_lp',
      nome:      dados.nome,
      email:     dados.email,
      telefone:  dados.telefone,
      produto:   'Consultoria',
      utms: {
        utm_source:   dados.utm_source,
        utm_medium:   dados.utm_medium,
        utm_campaign: dados.utm_campaign,
        utm_content:  dados.utm_content,
        utm_term:     dados.utm_term,
        fbclid:       dados.fbclid,
        gclid:        dados.gclid
      },
      dados_formulario: {
        instagram: dados.instagram,
        profissao: dados.profissao,
        dor:       dados.dor,
        situacao:  dados.situacao,
        renda:     dados.renda,
        autonomia: dados.autonomia
      }
    };

    const response = UrlFetchApp.fetch(CRM_URL, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-crm-secret': secret },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
    Logger.log('CRM respondeu ' + response.getResponseCode() + ': ' + response.getContentText());
  } catch (err) {
    Logger.log('❌ Erro ao chamar o CRM: ' + err.toString());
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
