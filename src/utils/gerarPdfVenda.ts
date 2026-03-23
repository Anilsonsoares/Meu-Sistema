import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Venda, Cliente } from '@/types/comstilo';
import logoComstilo from '@/assets/logo-comstilo.png';

const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const fmtData = (data?: string) => {
  if (!data) return 'Não informado';
  const [ano, mes, dia] = data.split('-');
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : data;
};

const gerarNumeroContrato = (id: Venda['id']) => {
  const base = String(id ?? '').replace(/\D+/g, '').slice(-6);
  return `MC-${(base || '000001').padStart(6, '0')}`;
};

const salvarPdf = (doc: jsPDF, nomeArquivo: string) => {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Ambiente sem suporte para download de arquivo.');
  }

  const blob = doc.output('blob');
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.href = url;
  link.download = nomeArquivo;
  link.rel = 'noopener';
  link.style.display = 'none';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

export function gerarPdfVendaMensal(
  vendas: Venda[],
  clientes: Cliente[],
  mes: string,
  ano: number
) {
  const doc = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const mesNome = MESES[parseInt(mes) - 1] || mes;

  // Header with logo
  try {
    doc.addImage(logoComstilo, 'PNG', 14, 8, 20, 20);
  } catch {}

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('Comstilo Móveis Sob Medida', 38, 16);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('FÁBRICA DE MÓVEIS SOARES LTDA · CNPJ: 14.282.572/0001-15', 38, 22);
  doc.text('Rua Araranguá, 314 - Ubatuba - São Francisco do Sul/SC · (47) 9 9676-7285', 38, 27);

  // Title
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text(`Relatório de Vendas — ${mesNome} ${ano}`, pageWidth / 2, 40, { align: 'center' });

  // Line separator
  doc.setDrawColor(200, 170, 100);
  doc.setLineWidth(0.8);
  doc.line(14, 43, pageWidth - 14, 43);

  // Table
  const rows = vendas.map(v => {
    const cli = clientes.find(c => c.id === v.clienteId)?.nome || '—';
    const saldo = v.valorProduto - v.totalEntrada;
    return [
      cli,
      fmt(v.valorProduto),
      fmt(v.totalEntrada),
      fmt(saldo),
      fmt(v.material),
      fmt(v.empresa),
      fmt(v.comissaoVendedor),      // antes era v.venda
      fmt(v.comissaoMarceneiro),    // antes era v.marceneiro
      v.fechamento || '—',
      v.entrega || '—',
    ];
  });

  const totais = vendas.reduce((acc, v) => ({
    valor: acc.valor + (v.valorProduto || 0),
    entrada: acc.entrada + (v.totalEntrada || 0),
    saldo: acc.saldo + (v.valorProduto || 0) - (v.totalEntrada || 0),
    material: acc.material + (v.material || 0),
    empresa: acc.empresa + (v.empresa || 0),
    venda: acc.venda + (v.comissaoVendedor || 0),
    marceneiro: acc.marceneiro + (v.comissaoMarceneiro || 0),
  }), { valor: 0, entrada: 0, saldo: 0, material: 0, empresa: 0, venda: 0, marceneiro: 0 });

  autoTable(doc, {
    startY: 48,
    head: [['Cliente', 'Valor', 'Entrada', 'Saldo', 'Material', 'Empresa', 'Comissão', 'Marceneiro', 'Fechamento', 'Entrega']],
    body: rows,
    foot: [['TOTAL', fmt(totais.valor), fmt(totais.entrada), fmt(totais.saldo), fmt(totais.material), fmt(totais.empresa), fmt(totais.venda), fmt(totais.marceneiro), '', '']],
    theme: 'grid',
    headStyles: {
      fillColor: [44, 62, 80],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [50, 50, 50],
    },
    footStyles: {
      fillColor: [240, 240, 240],
      textColor: [44, 62, 80],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [248, 248, 248],
    },
    styles: {
      cellPadding: 3,
      lineColor: [200, 200, 200],
      lineWidth: 0.3,
    },
    margin: { left: 14, right: 14 },
  });

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, 14, pageHeight - 8);
  doc.text('Comstilo Móveis Sob Medida — Documento confidencial', pageWidth - 14, pageHeight - 8, { align: 'right' });

  salvarPdf(doc, `vendas_${ano}_${mes}.pdf`);
}
export function gerarPdfMiniContratoVenda(venda: Venda, cliente?: Cliente) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margem = 16;
  const larguraUtil = pageWidth - (margem * 2);
  const numeroContrato = gerarNumeroContrato(venda.id);
  const dataEmissao = new Date().toLocaleDateString('pt-BR');
  const horaEmissao = new Date().toLocaleTimeString('pt-BR');

  try {
    doc.addImage(logoComstilo, 'PNG', margem, 10, 18, 18);
  } catch {}

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(44, 62, 80);
  doc.text('Comstilo Móveis Sob Medida', 38, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text('FÁBRICA DE MÓVEIS SOARES LTDA · CNPJ: 14.282.572/0001-15', 38, 22);
  doc.text('Rua Araranguá, 314 - Ubatuba - São Francisco do Sul/SC · (47) 9 9676-7285', 38, 27);

  doc.setDrawColor(200, 170, 100);
  doc.setLineWidth(0.6);
  doc.line(margem, 32, pageWidth - margem, 32);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(44, 62, 80);
  doc.text('Termo Resumido de Contratação', pageWidth / 2, 40, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text(`Contrato nº ${numeroContrato} - Emissão: ${dataEmissao}`, pageWidth / 2, 45, { align: 'center' });

  const saldo = (venda.valorProduto || 0) - (venda.totalEntrada || 0);
  const parcelas = venda.parcelas || [];
  const formaPagamento = venda.saldoNaEntrega
    ? `Entrada de ${fmt(venda.totalEntrada || 0)} + saldo de ${fmt(saldo)} no ato da entrega.`
    : parcelas.length > 0
      ? `Entrada de ${fmt(venda.totalEntrada || 0)} + ${parcelas.length} parcela(s) de ${fmt(parcelas[0]?.valor || 0)}.`
      : `Entrada de ${fmt(venda.totalEntrada || 0)} e saldo de ${fmt(saldo)}.`;

  autoTable(doc, {
    startY: 50,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 45, fontStyle: 'bold', fillColor: [248, 248, 248] },
      1: { cellWidth: larguraUtil - 45 },
    },
    body: [
      ['Contratante', cliente?.nome || 'Não informado'],
      ['CPF/CNPJ', cliente?.documento || 'Não informado'],
      ['Telefone', cliente?.telefone || 'Não informado'],
      ['Endereço', cliente ? `${cliente.logradouro || ''}, ${cliente.numero || 's/n'} - ${cliente.bairro || ''} - ${cliente.cidade || ''}/${cliente.estado || ''}`.trim() : 'Não informado'],
      ['Data do fechamento', fmtData(venda.fechamento)],
      ['Data prevista de entrega', fmtData(venda.entrega)],
      ['Valor total contratado', fmt(venda.valorProduto || 0)],
      ['Entrada', fmt(venda.totalEntrada || 0)],
      ['Saldo', fmt(saldo)],
      ['Forma de pagamento', formaPagamento],
      ['Escopo e observações', venda.obs || 'Produção e instalação de móveis sob medida conforme projeto aprovado.'],
    ],
    margin: { left: margem, right: margem },
  });

  const y = (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 135;

  const margemInferior = 18;
  let yAtual = y + 10;

  const garantirEspaco = (alturaNecessaria: number) => {
    if (yAtual + alturaNecessaria <= pageHeight - margemInferior) return;
    doc.addPage();
    yAtual = margem;
  };

  const escreverTitulo = (texto: string) => {
    garantirEspaco(8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(44, 62, 80);
    doc.text(texto, margem, yAtual);
    yAtual += 6;
  };

  const escreverParagrafo = (texto: string, recuo = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.7);
    doc.setTextColor(50, 50, 50);
    const larguraTexto = larguraUtil - recuo;
    const linhas = doc.splitTextToSize(texto, larguraTexto) as string[];
    const altura = linhas.length * 4.3;
    garantirEspaco(altura + 1.5);
    doc.text(linhas, margem + recuo, yAtual);
    yAtual += altura + 1.5;
  };

  escreverTitulo('CONDIÇÕES CONTRATUAIS RESUMIDAS PARA FABRICAÇÃO E INSTALAÇÃO DE MÓVEIS SOB MEDIDA');

  escreverTitulo('1. Objeto do Contrato');
  escreverParagrafo('Este instrumento resume as condições comerciais para a fabricação, entrega e instalação de móveis sob medida, conforme projeto e especificações aprovados pelas partes (anexos inclusos).');

  escreverTitulo('2. Início da Produção');
  escreverParagrafo('O início da produção está condicionado à:');
  escreverParagrafo('• Confirmação do pagamento de entrada (conforme orçamento);', 3);
  escreverParagrafo('• Validação final do projeto técnico e comercial pelas partes.', 3);

  escreverTitulo('3. Alterações no Projeto');
  escreverParagrafo('Solicitações de alteração após a aprovação técnica e comercial poderão implicar:');
  escreverParagrafo('• Reajuste de prazos de entrega;', 3);
  escreverParagrafo('• Aumento de custos e/ou materiais;', 3);
  escreverParagrafo('• Emissão de aditivo contratual para formalização.', 3);

  escreverTitulo('4. Entrega e Instalação');
  escreverParagrafo('A entrega e/ou montagem dependem de:');
  escreverParagrafo('• Acesso liberado e seguro ao local de instalação;', 3);
  escreverParagrafo('• Condições adequadas (ex.: piso nivelado, energia elétrica disponível);', 3);
  escreverParagrafo('• Adimplência total do contrato até a data prevista.', 3);
  escreverParagrafo('Qualquer impedimento imputável ao contratante acarretará custos adicionais de logística e diárias de equipe.');

  escreverTitulo('5. Prazos e Penalidades');
  escreverParagrafo('• Prazo de produção e instalação: 60 dias úteis após condições do item 2.', 3);
  escreverParagrafo('• Atrasos por força maior (ex.: greves, pandemias) ou culpa do contratante: sem penalidades.', 3);

  escreverTitulo('6. Forma de Pagamento');
  escreverParagrafo(`• Entrada: (${fmt(venda.totalEntrada || 0)});`, 3);
  escreverParagrafo(`• Parcelas intermediárias:(${parcelas.length > 0 ? `${parcelas.length} parcela(s) conforme tabela/cronograma` : 'não aplicável'});`, 3);
  escreverParagrafo(`• Saldo à vista na entrega/instalação (${fmt(saldo)}).`, 3);
  escreverParagrafo('Correção monetária pelo IPCA em caso de atraso superior a 7 dias.');

  escreverTitulo('7. Garantias e Responsabilidades');
  escreverParagrafo('• Garantia de 12 meses contra defeitos de fabricação (excluindo uso indevido ou manutenção inadequada).', 3);
  escreverParagrafo('• A contratada não se responsabiliza por danos a bens do contratante durante a instalação.', 3);
  escreverParagrafo('• O contratante deve fornecer condições seguras e seguro do local, se aplicável.', 3);

  escreverTitulo('8. Vigência e Anexos');
  escreverParagrafo('Este termo entra em vigor após assinatura de ambas as partes e complementa anexos como projeto, medição, orçamento e especificações técnicas. Qualquer divergência será resolvida pelo foro da Comarca de São Francisco do Sul/SC.');

  const dataExtenso = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  escreverParagrafo(`Local e Data: São Francisco do Sul/SC, ${dataExtenso}.`);

  garantirEspaco(50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(44, 62, 80);
  doc.text('Contratada:', margem, yAtual);
  yAtual += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  doc.setTextColor(50, 50, 50);
  doc.text('Comstilo Móveis', margem, yAtual);
  yAtual += 4.5;
  doc.text('CNPJ: 14.282.572/0001-15', margem, yAtual);
  yAtual += 6;
   doc.text('Nome: _______________________________', margem, yAtual);
  yAtual += 4.5;
  doc.text('Assinatura: _______________________________', margem, yAtual);
  yAtual += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(44, 62, 80);
  doc.text('Contratante:', margem, yAtual);
  yAtual += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  doc.setTextColor(50, 50, 50);
  doc.text('Nome: _______________________________', margem, yAtual);
  yAtual += 4.5;
  doc.text('CPF/CNPJ: _______________________________', margem, yAtual);
  yAtual += 4.5;
  doc.text('Assinatura: _______________________________', margem, yAtual);

  doc.setFontSize(8);
  doc.setTextColor(130, 130, 130);
  doc.text(`Documento gerado em ${dataEmissao} às ${horaEmissao} - ${numeroContrato}`, margem, pageHeight - 8);

  const nomeCliente = (cliente?.nome || 'cliente').toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  salvarPdf(doc, `Contrato_${nomeCliente}_${venda.id}.pdf`);
}
export function gerarPdfReciboComissao(
  profissional: { id: string; nome: string; tipo: string },
  detalhes: Array<{
    mes: string;
    cliente: string;
    valorVenda: number;
    comissao: number;
    paga: boolean;
  }>,
  ano: number,
  totais: { total: number; pago: number; pendente: number }
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margem = 16;
  const larguraUtil = pageWidth - (margem * 2);

  // Cabeçalho com logo e informações da empresa
  try {
    doc.addImage(logoComstilo, 'PNG', margem, 8, 18, 18);
  } catch {}

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('Comstilo Móveis Sob Medida', 38, 16);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('FÁBRICA DE MÓVEIS SOARES LTDA · CNPJ: 14.282.572/0001-15', 38, 22);
  doc.text('Rua Araranguá, 314 - Ubatuba - São Francisco do Sul/SC · (47) 9 9676-7285', 38, 27);

  doc.setDrawColor(200, 170, 100);
  doc.setLineWidth(0.6);
  doc.line(margem, 32, pageWidth - margem, 32);

  // Título
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('Recibo de Comissões', pageWidth / 2, 40, { align: 'center' });

  // Informações do profissional
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(50, 50, 50);
  doc.text(`Profissional: ${profissional.nome}`, margem, 52);
  doc.text(`Tipo: ${profissional.tipo === 'marceneiro' ? 'Marceneiro' : 'Vendedor'}`, margem, 59);
  doc.text(`Período: ${ano}`, margem, 66);
  doc.text(`Data de emissão: ${new Date().toLocaleDateString('pt-BR')}`, margem, 73);

  // Tabela de comissões
  const tableBody = detalhes.map(d => [
    d.mes,
    d.cliente,
    fmt(d.valorVenda),
    fmt(d.comissao),
    d.paga ? 'Pago' : 'Pendente'
  ]);

  autoTable(doc, {
    startY: 80,
    head: [['Mês', 'Cliente', 'Valor da Venda', 'Comissão', 'Status']],
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: [44, 62, 80],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [50, 50, 50],
    },
    alternateRowStyles: {
      fillColor: [248, 248, 248],
    },
    styles: {
      cellPadding: 3,
      lineColor: [200, 200, 200],
      lineWidth: 0.3,
    },
    margin: { left: margem, right: margem },
  });

  // Posição após a tabela
  let y = (doc as any).lastAutoTable.finalY + 10;

  // Totais
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('Resumo', margem, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Total de comissões: ${fmt(totais.total)}`, margem, y);
  y += 5;
  doc.text(`Total pago: ${fmt(totais.pago)}`, margem, y);
  y += 5;
  doc.text(`Total pendente: ${fmt(totais.pendente)}`, margem, y);

  // Linha de assinatura com nome do profissional
  y += 15;
  doc.line(margem, y, pageWidth - margem, y);
  y += 5;
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text('Declaro que recebi os valores de comissões acima citados', pageWidth / 2, y, { align: 'center' });
  y += 5;
  doc.setFontSize(8);
  doc.setTextColor(70, 70, 70);
  doc.text(profissional.nome, pageWidth / 2, y, { align: 'center' });

  // Rodapé
  const dataGeracao = new Date().toLocaleString('pt-BR');
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(`Documento gerado em ${dataGeracao} - Comstilo Móveis`, margem, pageHeight - 8);
  doc.text('Recibo de comissões', pageWidth - margem, pageHeight - 8, { align: 'right' });

  // Nome do arquivo
  const nomeArquivo = `recibo_comissao_${profissional.nome.replace(/[^a-z0-9]/gi, '_')}_${ano}.pdf`;
  salvarPdf(doc, nomeArquivo);
}