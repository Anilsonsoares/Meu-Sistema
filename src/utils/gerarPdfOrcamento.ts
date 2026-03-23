import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Orcamento, Cliente, ItemOrcamento } from '@/types/comstilo';
import logoComstilo from '@/assets/logo-comstilo.png';

const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export interface OpcaoSimulacao {
  nome: string;
  desconto: number;
}

export interface SimulacaoPdf {
  entradaValor: number;
  entradaPerc: number;
  opcoes: OpcaoSimulacao[];
}

export function gerarPdfOrcamento(
  orcamento: Orcamento,
  clientes: Cliente[],
  versaoIdx?: number,
  simulacao?: SimulacaoPdf
) {
  const versao = versaoIdx !== undefined
    ? orcamento.versoes[versaoIdx]
    : orcamento.versoes[orcamento.versoes.length - 1];
  if (!versao) return;

  const doc = new jsPDF('portrait', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 12;

  // ─── HEADER COM LOGO ───
  try {
    doc.addImage(logoComstilo, 'PNG', margin, y, 22, 22);
  } catch {}

  const headerX = margin + 28;
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('FÁBRICA DE MÓVEIS SOARES LTDA', headerX, y + 7);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('CNPJ: 14.282.572/0001-15 | Inscrição Estadual: 256.516.596', headerX, y + 13);
  doc.text('Rua Araranguá, 314 - Ubatuba - São Francisco do Sul/SC', headerX, y + 18);
  doc.text('Telefone: (47) 9 9676-7285 | E-mail: anilsons@gmail.com', headerX, y + 23);

  y += 30;

  // Linha separadora dourada
  doc.setDrawColor(200, 170, 100);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // ─── NÚMERO DO ORÇAMENTO E DATA ───
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text(`Orçamento Nº: ${orcamento.numero}`, margin, y);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Data de Emissão: ${versao.data}`, pageWidth - margin, y, { align: 'right' });
  y += 10;

  // ─── DADOS DO CLIENTE ───
  const cliente = clientes.find(c => c.nome === versao.cliente?.nome);
  
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(margin, y - 4, pageWidth - margin * 2, 28, 2, 2, 'F');

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('CLIENTE:', margin + 4, y + 2);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  const nomeCliente = versao.cliente?.nome || '—';
  doc.text(`Nome: ${nomeCliente}`, margin + 4, y + 8);

  const endereco = cliente
    ? `${cliente.logradouro || ''}, ${cliente.numero || ''} - ${cliente.bairro || ''} - ${cliente.cidade || ''}/${cliente.estado || ''}`
    : '';
  if (endereco.trim().length > 5) {
    doc.text(`Endereço: ${endereco}`, margin + 4, y + 14);
  }

  const telefone = cliente?.telefone || versao.cliente?.telefone || '';
  const email = cliente?.email || versao.cliente?.email || '';
  doc.text(`Telefone: ${telefone}`, margin + 4, y + 20);
  if (email) {
    doc.text(`E-mail: ${email}`, pageWidth / 2, y + 20);
  }

  y += 32;

  // ─── PROJETISTA / VENDEDOR ───
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('PROJETISTA VENDEDOR:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text('Anilson Soares', margin + 48, y);
  y += 8;

  // ─── ESPECIFICAÇÕES DO PROJETO ───
  doc.setFont('helvetica', 'bold');
  doc.text('ESPECIFICAÇÕES DO PROJETO:', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);

  if (versao.descricao) {
    doc.text(`Descrição: ${versao.descricao}`, margin + 4, y);
    y += 4;
  }
  doc.text('Prazo Estimado de Execução: 60 dias após aprovação', margin + 4, y);
  y += 4;
  const pagamento = versao.formaPagamento || 'Entrada de 40%, restante em até 10x no cartão ou boleto';
  doc.text(`Forma de Pagamento: ${pagamento}`, margin + 4, y);
  y += 8;

  // Linha separadora
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;

  // ─── ITENS AGRUPADOS POR AMBIENTE ───
  const grouped: Record<string, ItemOrcamento[]> = {};
  versao.itens.forEach(item => {
    (grouped[item.ambiente] = grouped[item.ambiente] || []).push(item);
  });

  // Calcular proporções para distribuir acréscimos
  const totalMaterial = versao.totalMaterial || 0;
  const acrescimos = (versao.totalEmpresa || 0) + (versao.totalMarceneiro || 0) + (versao.totalVendedor || 0);

  let itemNum = 1;
  const allRows: (string | number)[][] = [];

  Object.entries(grouped).forEach(([ambiente, items]) => {
    // Juntar descrições dos itens do ambiente
    const descricoes = items
      .map(item => item.descricaoItem)
      .filter(d => d && d.trim() !== '')
      .join('; ');

    // Somar custos do ambiente + acréscimos proporcionais
    const custoAmbiente = items.reduce((sum, item) => sum + item.custo, 0);
    const proporcao = totalMaterial > 0 ? custoAmbiente / totalMaterial : 0;
    const valorAmbiente = custoAmbiente + proporcao * acrescimos;

    allRows.push([
      String(itemNum).padStart(2, '0'),
      `${ambiente}${descricoes ? ' — ' + descricoes : ''}`,
      fmt(valorAmbiente),
    ]);
    itemNum++;
  });

  // Linha de subtotal se houver desconto
  if (versao.desconto && versao.desconto > 0) {
    const subtotal = (versao.totalMaterial || 0) + acrescimos;
    allRows.push([
      { content: 'Subtotal', colSpan: 2, styles: { fontStyle: 'bold', halign: 'right', fontSize: 9 } } as any,
      { content: fmt(subtotal), styles: { fontStyle: 'normal', fontSize: 9 } } as any,
    ]);
    allRows.push([
      { content: `Desconto (${versao.desconto}%)`, colSpan: 2, styles: { fontStyle: 'bold', halign: 'right', fontSize: 9, textColor: [180, 40, 40] } } as any,
      { content: `- ${fmt(versao.valorDesconto || 0)}`, styles: { fontStyle: 'bold', fontSize: 9, textColor: [180, 40, 40] } } as any,
    ]);
  }

  // Linha de total
  allRows.push([
    { content: 'Total', colSpan: 2, styles: { fontStyle: 'bold', halign: 'right', fontSize: 10 } } as any,
    { content: fmt(versao.total), styles: { fontStyle: 'bold', fontSize: 10 } } as any,
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Item', 'Descrição', 'Valor (R$)']],
    body: allRows,
    theme: 'grid',
    headStyles: {
      fillColor: [44, 62, 80],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [50, 50, 50],
    },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 35, halign: 'right' },
    },
    styles: {
      cellPadding: 3,
      lineColor: [200, 200, 200],
      lineWidth: 0.3,
    },
    margin: { left: margin, right: margin },
  });

  // @ts-ignore
  y = doc.lastAutoTable.finalY + 10;

  // ─── TERMOS E CONDIÇÕES ───
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // ─── SIMULAÇÃO DE DESCONTOS ───
  if (simulacao && simulacao.opcoes.length > 0) {
    if (y > pageHeight - 80) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(44, 62, 80);
    doc.text('SIMULAÇÃO DE PAGAMENTO:', margin, y);
    y += 6;

    if (simulacao.entradaValor > 0) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text(
        `Entrada: ${fmt(simulacao.entradaValor)} (${simulacao.entradaPerc.toFixed(1)}%)`,
        margin + 4, y
      );
      y += 5;
    }

    const baseSimulacao = simulacao.entradaValor > 0
      ? versao.total - simulacao.entradaValor
      : versao.total;

    const simRows = simulacao.opcoes.map(op => {
      const valorComDesc = baseSimulacao * (1 - op.desconto / 100);
      const totalFinal = simulacao.entradaValor + valorComDesc;
      const economia = versao.total - totalFinal;
      return [
        op.nome,
        `${op.desconto}%`,
        fmt(valorComDesc),
        fmt(totalFinal),
        economia > 0 ? `- ${fmt(economia)}` : '—',
      ];
    });

    const simHead = simulacao.entradaValor > 0
      ? ['Forma de Pagamento', 'Desc.', 'Restante', 'Total Final', 'Economia']
      : ['Forma de Pagamento', 'Desc.', 'Valor', 'Total Final', 'Economia'];

    autoTable(doc, {
      startY: y,
      head: [simHead],
      body: simRows,
      theme: 'grid',
      headStyles: {
        fillColor: [200, 170, 100],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      bodyStyles: { fontSize: 8, textColor: [50, 50, 50] },
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 18, halign: 'center' },
        2: { cellWidth: 30, halign: 'right' },
        3: { cellWidth: 30, halign: 'right' },
        4: { cellWidth: 28, halign: 'right' },
      },
      styles: { cellPadding: 2.5, lineColor: [200, 200, 200], lineWidth: 0.3 },
      margin: { left: margin, right: margin },
    });

    // @ts-ignore
    y = doc.lastAutoTable.finalY + 10;
  }

  // Check if we need a new page
  if (y > pageHeight - 80) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('TERMOS E CONDIÇÕES:', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);

  const termos = [
    '1. O orçamento é válido por 30 dias.',
    '2. Materiais conforme especificações técnicas.',
    '3. Instalação inclusa.',
    '4. Garantia de 1 ano para mão de obra (não cobre mau uso).',
    '5. Aprovação sujeita à disponibilidade de materiais.',
  ];

  termos.forEach(t => {
    doc.text(t, margin + 4, y);
    y += 5;
  });

  y += 10;

  // ─── AUTORIZAÇÃO / ASSINATURAS ───
  if (y > pageHeight - 40) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('AUTORIZAÇÃO', pageWidth / 2, y, { align: 'center' });
  y += 12;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  // Assinatura do cliente
  doc.text('Assinatura do Cliente: _________________________', margin, y);
  y += 10;

  // Assinatura do responsável
  doc.text('Assinatura Responsável: _________________________', margin, y);
  y += 6;
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text('Anilson Soares - Fábrica de Móveis Soares', margin, y);

  // ─── RODAPÉ ───
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text(
    `Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`,
    margin,
    pageHeight - 8
  );
  doc.text(
    'Comstilo Móveis Sob Medida — Documento confidencial',
    pageWidth - margin,
    pageHeight - 8,
    { align: 'right' }
  );

  doc.save(`orcamento_${orcamento.numero}.pdf`);
}
