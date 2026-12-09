// Dados-base do roteiro (fonte: Eurotrip_2027_Contexto_Completo.md, ref. 04/12/2026).
// Nada de códigos, PINs ou dados pessoais aqui: esses ficam só no aparelho (IndexedDB),
// preenchidos dentro do app. Valores para 2 pessoas.

window.TRIP = {
  title: 'Eurotrip 2027',
  travelers: 2,
  start: '2027-02-09',
  end: '2027-03-04',
  dataVersion: '2026-12-04',

  // Campos sugeridos por tipo (aparecem vazios para preencher no app)
  fieldTemplates: {
    flight: ['Localizador / PNR', 'Nº do bilhete (eticket)', 'Assentos', 'Terminal / portão', 'Link do cartão de embarque'],
    train: ['Código da reserva', 'Nº do bilhete', 'Vagão / assentos', 'Plataforma'],
    stay: ['Código da reserva', 'Endereço', 'Instruções de check-in', 'Código da porta / chave / cofre', 'Wi-Fi (rede / senha)', 'Contato do anfitrião / hotel'],
    stop: ['Guarda-volumes (local / código)'],
    daytrip: ['Bilhetes / códigos', 'Horário de ida', 'Horário de volta'],
    activity: ['Código da reserva', 'Endereço / ponto de encontro'],
    doc: []
  },

  items: [
    // ---------------- VOOS / TRENS / PARADAS ----------------
    {
      id: 't01', kind: 'flight', cat: 'voo', status: 'comprado',
      title: 'São Paulo → Roma → Amsterdã', carrier: 'ITA Airways',
      from: 'São Paulo (GRU) T3', to: 'Amsterdã (AMS)',
      date: '2027-02-09', time: '20:40', endDate: '2027-02-10', endTime: '17:05',
      brl: 6836.00, committed: true, installments: '4x de R$ 1.709,00',
      details: [
        ['Voo 1', 'AZ 679 · GRU T3 20h40 → FCO 12h00 (10/02)'],
        ['Conexão em Roma', '2h30 · troca de terminal (T3 → T1, conforme comprovante)'],
        ['Voo 2', 'AZ 110 · FCO 14h30 → AMS 17h05'],
        ['Duração total', '16h25'],
        ['Tarifa', 'Economy Light, não reembolsável'],
        ['Bagagem', 'Item pessoal 40×30×15 cm + mala de cabine até 8 kg (55×40×23 cm). Sem mala despachada.']
      ],
      notes: 'Valor registrado R$ 6.836,00 (há referência a R$ 6.836,02; conferir centavos na fatura).'
    },
    {
      id: 't02', kind: 'train', cat: 'trem', status: 'comprado',
      title: 'Trem Amsterdã → Hamburgo',
      from: 'Amsterdã', to: 'Hamburgo',
      date: '2027-02-13', time: '10:00', endTime: '16:15',
      brl: 480.00, committed: true,
      details: [['Horário', 'Vem do registro anterior do roteiro — conferir no bilhete']],
      warn: 'Horário a conferir no bilhete.'
    },
    {
      id: 't03', kind: 'train', cat: 'trem', status: 'comprado',
      title: 'Trem Hamburgo → Berlim', carrier: 'ICE 509',
      from: 'Hamburgo', to: 'Berlin Hbf',
      date: '2027-02-15', time: '10:35', endTime: '12:21',
      brl: 259.40, committed: true,
      details: [['Trem', 'ICE 509 (planejamento anterior)'], ['Horário', 'Conferir no bilhete']],
      warn: 'Horário a conferir no bilhete.'
    },
    {
      id: 't04', kind: 'train', cat: 'trem', status: 'comprado',
      title: 'Trem Berlim → Dresden', carrier: 'RJ 173 · Deutsche Bahn',
      from: 'Berlin Hbf', to: 'Dresden Hbf',
      date: '2027-02-18', time: '09:28', endTime: '11:07',
      eur: 43.98, brl: 285.35, committed: true,
      details: [['Duração', '1h39'], ['Valor', '€ 43,98 (≈ R$ 285,35, câmbio estimado)']]
    },
    {
      id: 'p01', kind: 'stop', cat: null, status: 'planejado',
      title: 'Parada em Dresden', from: 'Dresden', to: 'Dresden',
      date: '2027-02-18', time: '11:07', endTime: '21:10',
      details: [['Hospedagem', 'Nenhuma — só passar o dia'], ['Malas', 'Guardar na estação (Dresden Hbf) se necessário']]
    },
    {
      id: 't05', kind: 'train', cat: 'trem', status: 'confirmar',
      title: 'Trem Dresden → Praga', carrier: 'Super Sparpreis Europa',
      from: 'Dresden Hbf', to: 'Praha hl. n.',
      date: '2027-02-18', time: '21:10', endTime: '23:37',
      eur: 59.98, brl: 389.16, committed: true,
      details: [['Duração', '2h27'], ['Valor', '€ 59,98 (≈ R$ 389,16)'], ['Estação', 'Praha hl. n. — NÃO é Warszawa Praga']],
      warn: 'Confirmar se o bilhete foi emitido para 2 adultos antes de comprar de novo.'
    },
    {
      id: 't06', kind: 'train', cat: 'trem', status: 'comprado',
      title: 'Trem Praga → Viena', carrier: 'České dráhy (via Omio)',
      from: 'Praha hl. n.', to: 'Wien Hbf',
      date: '2027-02-21', time: '08:36', endTime: '12:49',
      brl: 266.00, committed: true, installments: '3x sem juros',
      details: [['Duração', '4h13, direto'], ['Vagão / assentos', 'Vagão 366, assentos 81 e 83']]
    },
    {
      id: 't07', kind: 'train', cat: 'trem', status: 'comprado',
      title: 'Trem Viena → Salzburgo', carrier: 'RJX 11860 · ÖBB (via DB)',
      from: 'Wien Hbf', to: 'Salzburg Hbf',
      date: '2027-02-24', time: '10:28', endTime: '12:53',
      eur: 39.80, brl: 258.22, committed: true,
      details: [['Duração', '2h25, direto'], ['Valor', '€ 39,80 (≈ R$ 258,22)'], ['Comprado em', '03/12/2026'], ['Impressão', 'Confirmação ÖBB via DB pode pedir bilhete impresso']]
    },
    {
      id: 'h01', kind: 'daytrip', cat: 'passeio', status: 'planejado',
      title: 'Bate-volta a Hallstatt', from: 'Salzburgo', to: 'Hallstatt',
      date: '2027-02-26',
      brl: 450.00, committed: false, estimate: true,
      details: [
        ['Transporte', 'A definir — ônibus via Bad Ischl / Gosaumühle, ou trem + barco. Comparar horários de inverno.'],
        ['Sugestão preliminar', 'Sair ~7h30 e voltar entre 18h30 e 19h (não são horários de bilhete)'],
        ['Custo', '~R$ 450 de transporte (estimativa, não comprado)'],
        ['Hospedagem', 'Nenhuma — voltar para Salzburgo no mesmo dia']
      ],
      warn: 'Transporte ainda não definido nem comprado.'
    },
    {
      id: 't08', kind: 'train', cat: 'trem', status: 'comprado',
      title: 'Trem Salzburgo → Aeroporto de Viena', carrier: 'ÖBB (via DB)',
      from: 'Salzburg Hbf', to: 'Flughafen Wien',
      date: '2027-02-27', time: '12:11', endTime: '15:27',
      eur: 49.80, brl: 323.11, committed: true,
      details: [['Duração', '3h16 — conferir se há conexão'], ['Destino', 'Flughafen Wien (aeroporto), não Wien Hbf'], ['Valor', '€ 49,80 (≈ R$ 323,11)']],
      warn: 'Janela de 2h03 até o voo; bilhetes independentes. Acompanhar o trem e ir direto ao portão.'
    },
    {
      id: 't09', kind: 'flight', cat: 'voo', status: 'comprado',
      title: 'Voo Viena → Roma', carrier: 'Ryanair FR7177',
      from: 'Viena (VIE)', to: 'Roma Fiumicino (FCO)',
      date: '2027-02-27', time: '17:30', endTime: '19:15',
      eur: 148.79, brl: 965.29, committed: true,
      details: [
        ['Voo', 'FR7177, direto, 1h45'],
        ['Assentos', '09A e 09B'],
        ['Bagagem', 'Prioridade + 2 malas de cabine por passageiro (conferir pesos/dimensões)'],
        ['Valor', '€ 148,79 com extras (≈ R$ 965,29)'],
        ['Check-in', 'Fazer check-in online antes, conforme prazo da tarifa']
      ]
    },
    {
      id: 't10', kind: 'flight', cat: 'voo', status: 'cotado',
      title: 'Voo Roma → Madri → São Paulo', carrier: 'Air Europa (cotação)',
      from: 'Roma (FCO)', to: 'São Paulo (GRU)',
      date: '2027-03-03', time: '18:25', endDate: '2027-03-04', endTime: '06:30',
      brl: 4113.00, committed: false, estimate: true,
      details: [
        ['Duração', '16h05, conexão de 2h50 em Madri'],
        ['Bagagem', '1 mala de mão gratuita por passageiro (conferir no checkout)'],
        ['Valor', 'R$ 4.113 para 2 (cotação Google Voos de 03/12/2026)']
      ],
      warn: 'AINDA NÃO COMPRADO.'
    },

    // ---------------- HOSPEDAGENS ----------------
    { id: 's1', kind: 'stay', cat: 'hospedagem', status: 'reservado', city: 'Amsterdã', title: 'Hospedagem em Amsterdã',
      checkIn: '2027-02-10', checkOut: '2027-02-13', nights: 3, brl: 1862.36, committed: true, installments: '2x de R$ 931,18', details: [] },
    { id: 's2', kind: 'stay', cat: 'hospedagem', status: 'reservado', city: 'Hamburgo', title: 'Hospedagem em Hamburgo',
      checkIn: '2027-02-13', checkOut: '2027-02-15', nights: 2, brl: 1065.06, committed: true, installments: '3x de R$ 355,02', details: [] },
    { id: 's3', kind: 'stay', cat: 'hospedagem', status: 'reservado', city: 'Berlim', title: 'Hospedagem em Berlim',
      checkIn: '2027-02-15', checkOut: '2027-02-18', nights: 3, brl: 1193.86, committed: true, installments: '3x de ~R$ 397,95', details: [] },
    { id: 's4', kind: 'stay', cat: 'hospedagem', status: 'pago', city: 'Praga', title: 'Airbnb em Praga',
      checkIn: '2027-02-18', checkOut: '2027-02-21', nights: 3, brl: 1119.79, committed: true, installments: '3x sem juros',
      details: [['Localização', 'Perto de Praha hlavní nádraží (estação central)']],
      warn: 'Chegada 23h37 — confirmar check-in tardio / acesso autônomo (pode passar da meia-noite).' },
    { id: 's5', kind: 'stay', cat: 'hospedagem', status: 'reservado', city: 'Viena', title: 'Hotel Deutschmeister',
      checkIn: '2027-02-21', checkOut: '2027-02-24', nights: 3, eur: 178.20, brl: 1099.00, committed: true,
      details: [['Quarto', 'Duplo, 3 noites'], ['Pagamento', '€ 178,20 — cobrança programada (€0 pago no comprovante)']] },
    { id: 's6', kind: 'stay', cat: 'hospedagem', status: 'pago', city: 'Salzburgo', title: 'Airbnb em Salzburgo (anfitrião Stoye)',
      checkIn: '2027-02-24', checkInTime: '15:00', checkOut: '2027-02-27', checkOutTime: '11:00', nights: 3, brl: 1670.00, committed: true,
      details: [['Localização', 'Perto de Salzburg Hauptbahnhof'], ['Chegada', 'Trem chega 12h53; check-in só às 15h']] },
    { id: 's7', kind: 'stay', cat: 'hospedagem', status: 'reservado', city: 'Roma', title: 'Domus Filiberto by Local Domus',
      checkIn: '2027-02-27', checkInTime: '14:00', checkOut: '2027-03-03', checkOutTime: '10:00', nights: 4, brl: 1800.00, committed: true,
      address: 'Via Emanuele Filiberto, 29, 00185 Roma, Itália',
      details: [
        ['Endereço', 'Via Emanuele Filiberto, 29, 00185 Roma'],
        ['Quarto', 'Triplo básico, banheiro compartilhado, sem refeições'],
        ['Check-in', '14h até meia-noite'], ['Check-out', '08h–10h'],
        ['Pagamento', 'Pagar 7 dias antes (previsão 20/02/2027)'],
        ['Último dia', 'Pedir para guardar malas após o check-out']
      ],
      warn: 'Chegada após voo das 19h15 — check-in só até meia-noite.' },

    // ---------------- PASSEIOS (seção própria) ----------------
    { id: 'a1', kind: 'activity', cat: 'passeio', status: 'pago', city: 'Viena', title: 'Luz da Criação — Categoria I',
      eur: 47.04, brl: 290.20, committed: true,
      details: [['Ingressos', '2 × Categoria I'], ['Valor', '€ 47,04 (R$ 290,20)']],
      warn: 'Data/horário não informados no comprovante — confirmar.' },
    { id: 'a2', kind: 'activity', cat: 'passeio', status: 'reservado', city: 'Viena', title: 'Upper Belvedere — O Beijo (Klimt)',
      date: '2027-02-22', time: '10:00', brl: 279.00, committed: true,
      details: [['Inclui', 'Belvedere Superior, coleção permanente, 2 adultos'], ['Cancelamento grátis', 'Até 21/02/2027 às 10h']] },

    // ---------------- DOCUMENTOS E CONTATOS ----------------
    { id: 'd1', kind: 'doc', title: 'Passaportes', fields: ['Passaporte 1 — nº / validade', 'Passaporte 2 — nº / validade'], details: [['Dica', 'Anexe foto da página de dados de cada um']] },
    { id: 'd2', kind: 'doc', title: 'Seguro-viagem', fields: ['Seguradora', 'Nº da apólice', 'Telefone de emergência'], details: [['Status', 'Ainda não registrado no planejamento']] },
    { id: 'd3', kind: 'doc', title: 'ETIAS / entrada Schengen', fields: ['ETIAS 1', 'ETIAS 2'], details: [['Status', 'Verificar em fonte oficial se é exigido em fev/2027'], ['Site oficial', 'travel-europe.europa.eu/etias']] },
    { id: 'd4', kind: 'doc', title: 'Cartões e banco', fields: ['Banco / cartão — telefone para bloqueio (exterior)', 'Cartão reserva'], details: [['Aviso', 'Não guarde números completos de cartão nem senhas aqui']] },
    { id: 'd5', kind: 'doc', title: 'Contatos de emergência', fields: ['Consulado / embaixada', 'Contato no Brasil', 'Outro contato'], details: [['Emergência', '112 funciona em todos os países da UE']] },
    { id: 'd6', kind: 'doc', title: 'Chip / eSIM', fields: ['Operadora / plano', 'Código de ativação'], details: [] },
    { id: 'd7', kind: 'doc', title: 'Outros comprovantes', fields: [], details: [['Uso', 'Qualquer arquivo que não se encaixe em outro item']] }
  ],

  todos: [
    'Comprar Roma → São Paulo (03/03/2027), de preferência o Air Europa das 18h25',
    'Verificar se o bilhete Dresden → Praga (18/02) foi emitido para 2 adultos',
    'Organizar ida e volta a Hallstatt (26/02) com horários de inverno',
    'Conferir conexões do trem Salzburgo → Flughafen Wien (27/02) e plano B para a janela de 2h03',
    'Conferir nomes, documentos e franquia de bagagem em todos os bilhetes',
    'Fazer check-in online da Ryanair no prazo',
    'Confirmar check-in tardio em Praga (18/02) e chegada em Roma (27/02)',
    'Conferir cobrança do Hotel Deutschmeister (€ 178,20)',
    'Reservar saldo para Roma (R$ 1.800, previsão 20/02)',
    'Atualizar valores em reais dos itens em euro quando a fatura fechar',
    'Confirmar data/horário do Luz da Criação',
    'Organizar traslados, transporte urbano e guarda-volumes (Dresden e Roma)',
    'Seguro-viagem, validade dos passaportes, ETIAS e regras migratórias',
    'Conferir taxa turística de Roma/Viena',
    'Anexar todos os bilhetes e comprovantes neste app (e imprimir os que exigirem)'
  ],

  projection: [
    { label: 'Voo Roma → São Paulo (cotação)', brl: 4113, item: 't10' },
    { label: 'Transporte Hallstatt (estimativa)', brl: 450, item: 'h01' },
    { label: 'Alimentação econômica (meta)', brl: 4700 },
    { label: 'Transporte urbano e traslados (verba)', brl: 1000, brlMax: 1500 }
  ],

  info: [
    { title: 'Estações certas', lines: [
      'Berlim: Berlin Hbf', 'Dresden: Dresden Hbf',
      'Praga: Praha hl. n. (hlavní nádraží) — NÃO Warszawa Praga',
      'Viena centro: Wien Hbf', 'Salzburgo: Salzburg Hbf',
      'Aeroporto de Viena: Flughafen Wien (não confundir com Wien Hbf)'] },
    { title: '27/02 — Salzburgo → aeroporto → Roma', lines: [
      'Trem 12h11 → Flughafen Wien 15h27; voo FR7177 às 17h30.',
      'Margem de 2h03 com bilhetes independentes: sem proteção se o trem atrasar.',
      'Check-in online da Ryanair antes; ir direto à segurança/portão.',
      'Acompanhar o trem no app da ÖBB e ter um plano B pensado.',
      'Chegada em Roma 19h15; check-in da hospedagem só até meia-noite.'] },
    { title: 'Moedas', lines: [
      'Euro: Países Baixos, Alemanha, Áustria e Itália.',
      'Coroa tcheca (CZK): República Tcheca.'] },
    { title: 'Entrada na Europa', lines: [
      'Os 5 países são Schengen. Regra geral: até 90 dias em 180, sem visto, para turismo.',
      'ETIAS: verificar em fonte oficial antes de fev/2027.',
      'Isto é orientação de planejamento, não verificação jurídica.'] },
    { title: 'Câmbio usado nas estimativas', lines: [
      '≈ R$ 6,49 / € (referência histórica).',
      'Substituir pelos lançamentos reais do cartão quando a fatura fechar.'] }
  ]
};
