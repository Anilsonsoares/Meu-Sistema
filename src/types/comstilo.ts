export interface Material {
  id: string;
  nome: string;
  categoria: string;
  valor: number;
}

export interface ItemOrcamento {
  id: string;
  ambiente: string;
  nome: string;
  categoria: string;
  descricaoItem: string;
  quantidade: number;
  custo: number;
  descricaoAmbiente: string;
}

export interface ClienteData {
  nome: string;
  cpf: string;
  rg: string;
  telefone: string;
  email: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
}

export interface VersaoOrcamento {
  data: string;
  cliente: ClienteData;
  descricao: string;
  formaPagamento: string;
  status: 'Em elaboração' | 'Enviado' | 'Aprovado' | 'Perdido';
  totalMaterial: number;
  totalEmpresa: number;
  totalMarceneiro: number;
  totalVendedor: number;
  percMarceneiro: number;
  percVendedor: number;
  percEmpresa: number;
  total: number;
  desconto?: number;
  valorDesconto?: number;
  itens: ItemOrcamento[];
}

export interface Orcamento {
  numero: string;
  versoes: VersaoOrcamento[];
}

export interface Cliente {
  id: string;
  nome: string;
  tipo: 'PF' | 'PJ';
  documento: string;
  rg: string;
  telefone: string;
  email: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  obs: string;
}

export interface Parcela {
  id: string;
  valor: number;
  dataVencimento: string;
  dataPagamento?: string;
  pago: boolean;
}

export interface Profissional {
  id: string;
  nome: string;
  tipo: 'marceneiro' | 'vendedor';
}

export interface Venda {
  id: number;
  clienteId: string;
  orcamentoNumero?: string;
  valorProduto: number;
  totalEntrada: number;
  qtdeVezes: number;
  material: number;
  empresa: number;
  comissaoVendedor: number;   // antes era "venda"
  comissaoMarceneiro: number; // antes era "marceneiro"
  marceneiroId?: string;
  vendedorId?: string;
  fechamento: string;
  entrega: string;
  obs: string;
  parcelas?: Parcela[];
  saldoNaEntrega?: boolean;
  comissaoMarceneiroPaga?: boolean;
  dataPagamentoMarceneiro?: string;
  comissaoVendedorPaga?: boolean;
  dataPagamentoVendedor?: string;
}

export interface ConfigVendas {
  percMaterial: number;
  percEmpresa: number;
  percVenda: number;
  percMarceneiro: number;
}

export interface MetaVendas {
  [mesAno: string]: number;
}

export interface Peca {
  quantidade: number;
  altura: number;
  largura: number;
}

export interface ChapasData {
  altura: number;
  largura: number;
  pecas: Peca[];
}

export type TabId = 'dashboard' | 'orcamentos' | 'clientes' | 'chapas' | 'vendas';