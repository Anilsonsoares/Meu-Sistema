import { Material, Orcamento, Cliente, Venda, ConfigVendas, ChapasData, MetaVendas } from '@/types/comstilo';
import { useLocalStorage } from './useLocalStorage';

const DEFAULT_MATERIALS: Material[] = [
  { id: '1', nome: 'MDF Branco 15mm', categoria: 'Chapas', valor: 85.50 },
  { id: '2', nome: 'MDF Carvalho 15mm', categoria: 'Chapas', valor: 120.75 },
  { id: '3', nome: 'Rodapé MDF 8cm', categoria: 'Acabamentos', valor: 25.90 },
  { id: '4', nome: 'Puxador Moderno', categoria: 'Ferragens', valor: 18.50 },
  { id: '5', nome: 'Corrediça 45kg', categoria: 'Ferragens', valor: 65.20 },
];

const DEFAULT_CONFIG: ConfigVendas = {
  percMaterial: 40,
  percEmpresa: 20,
  percVenda: 5,
  percMarceneiro: 10,
};

const DEFAULT_CHAPAS: ChapasData = {
  altura: 275,
  largura: 184,
  pecas: [],
};

export function useComstilo() {
  const [materiais, setMateriais] = useLocalStorage<Material[]>('comstilo_materiais_v5', DEFAULT_MATERIALS);
  const [orcamentos, setOrcamentos] = useLocalStorage<Orcamento[]>('comstilo_orcamentos_v5', []);
  const [clientes, setClientes] = useLocalStorage<Cliente[]>('comstilo_clientes_v5', []);
  const [vendasPorMes, setVendasPorMes] = useLocalStorage<Record<string, Venda[]>>('comstilo_vendas_v5', {});
  const [configVendas, setConfigVendas] = useLocalStorage<ConfigVendas>('comstilo_config_v5', DEFAULT_CONFIG);
  const [chapas, setChapas] = useLocalStorage<ChapasData>('comstilo_chapas_v5', DEFAULT_CHAPAS);
  const [metasVendas, setMetasVendas] = useLocalStorage<MetaVendas>('comstilo_metas_v5', {});

  return {
    materiais, setMateriais,
    orcamentos, setOrcamentos,
    clientes, setClientes,
    vendasPorMes, setVendasPorMes,
    configVendas, setConfigVendas,
    chapas, setChapas,
    metasVendas, setMetasVendas,
  };
}
