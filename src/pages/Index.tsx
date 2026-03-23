import { useState } from 'react';
import { TabId } from '@/types/comstilo';
import { useComstilo } from '@/hooks/useComstilo';
import { Header } from '@/components/Header';
import { Dashboard } from '@/components/Dashboard';
import { Orcamentos } from '@/components/Orcamentos';
import { Clientes } from '@/components/Clientes';
import { Chapas } from '@/components/Chapas';
import { Vendas } from '@/components/Vendas';

const Index = () => {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const store = useComstilo();

  return (
    <div className="min-h-screen p-2 sm:p-4">
      <div className="max-w-[1400px] mx-auto bg-card rounded-2xl shadow-elevated overflow-hidden">
        <Header activeTab={activeTab} onTabChange={setActiveTab} clientes={store.clientes} orcamentos={store.orcamentos} vendasPorMes={store.vendasPorMes} />
        <main className="p-4 sm:p-6">
          {activeTab === 'dashboard' && (
            <Dashboard
              orcamentos={store.orcamentos}
              clientes={store.clientes}
              vendasPorMes={store.vendasPorMes}
              metasVendas={store.metasVendas}
              setMetasVendas={store.setMetasVendas}
            />
          )}
          {activeTab === 'orcamentos' && (
            <Orcamentos
              materiais={store.materiais}
              setMateriais={store.setMateriais}
              orcamentos={store.orcamentos}
              setOrcamentos={store.setOrcamentos}
              clientes={store.clientes}
            />
          )}
          {activeTab === 'clientes' && (
            <Clientes
              clientes={store.clientes}
              setClientes={store.setClientes}
            />
          )}
          {activeTab === 'chapas' && (
            <Chapas
              chapas={store.chapas}
              setChapas={store.setChapas}
            />
          )}
          {activeTab === 'vendas' && (
            <Vendas
              vendasPorMes={store.vendasPorMes}
              setVendasPorMes={store.setVendasPorMes}
              configVendas={store.configVendas}
              setConfigVendas={store.setConfigVendas}
              clientes={store.clientes}
              orcamentos={store.orcamentos}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default Index;
