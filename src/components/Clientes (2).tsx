import { useState } from 'react';
import { Cliente } from '@/types/comstilo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pencil, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

interface ClientesProps {
  clientes: Cliente[];
  setClientes: (fn: (prev: Cliente[]) => Cliente[]) => void;
}

const emptyCliente: Omit<Cliente, 'id'> = {
  nome: '', tipo: 'PF', documento: '', rg: '', telefone: '', email: '',
  cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', obs: '',
};

export function Clientes({ clientes, setClientes }: ClientesProps) {
  const [form, setForm] = useState<Omit<Cliente, 'id'>>(emptyCliente);
  const [editId, setEditId] = useState<string | null>(null);

  const handleSave = () => {
    if (!form.nome.trim()) { toast.error('Nome é obrigatório'); return; }
    if (editId) {
      setClientes(prev => prev.map(c => c.id === editId ? { ...c, ...form } : c));
      toast.success('Cliente atualizado!');
    } else {
      const newCli: Cliente = { ...form, id: 'cli_' + Date.now() + '_' + Math.floor(Math.random() * 100000) };
      setClientes(prev => [...prev, newCli]);
      toast.success('Cliente cadastrado!');
    }
    setForm(emptyCliente);
    setEditId(null);
  };

  const handleEdit = (cli: Cliente) => {
    setEditId(cli.id);
    const { id, ...rest } = cli;
    setForm(rest);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Excluir este cliente?')) return;
    setClientes(prev => prev.filter(c => c.id !== id));
    toast.success('Cliente excluído');
  };

  const fields: { key: keyof Omit<Cliente, 'id'>; label: string; placeholder: string; type?: string }[] = [
    { key: 'nome', label: 'Nome completo *', placeholder: 'Nome do cliente' },
    { key: 'documento', label: 'CPF/CNPJ', placeholder: '000.000.000-00' },
    { key: 'rg', label: 'RG', placeholder: 'RG' },
    { key: 'telefone', label: 'Telefone / WhatsApp', placeholder: '(47) 99999-9999' },
    { key: 'email', label: 'E-mail', placeholder: 'cliente@exemplo.com', type: 'email' },
    { key: 'cep', label: 'CEP', placeholder: '01310-000' },
    { key: 'logradouro', label: 'Rua / Avenida', placeholder: 'Rua, Avenida...' },
    { key: 'numero', label: 'Número', placeholder: '123' },
    { key: 'complemento', label: 'Complemento', placeholder: 'Apto, bloco...' },
    { key: 'bairro', label: 'Bairro', placeholder: 'Bairro' },
    { key: 'cidade', label: 'Cidade', placeholder: 'Cidade' },
    { key: 'estado', label: 'Estado', placeholder: 'UF' },
  ];

  return (
    <div className="animate-fade-in">
      <h2 className="text-xl font-bold text-primary mb-4 pb-2 border-b-2 border-accent">Clientes</h2>

      <div className="bg-card rounded-xl p-5 shadow-card border border-border mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {fields.map(f => (
            <div key={f.key} className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-foreground">{f.label}</label>
              <Input
                type={f.type || 'text'}
                placeholder={f.placeholder}
                value={(form[f.key] as string) || ''}
                onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
              />
            </div>
          ))}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-foreground">Tipo</label>
            <select
              value={form.tipo}
              onChange={e => setForm(prev => ({ ...prev, tipo: e.target.value as 'PF' | 'PJ' }))}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="PF">Pessoa Física</option>
              <option value="PJ">Pessoa Jurídica</option>
            </select>
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
            <label className="text-xs font-semibold text-foreground">Observações</label>
            <textarea
              className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Histórico, preferências, indicações..."
              value={form.obs || ''}
              onChange={e => setForm(prev => ({ ...prev, obs: e.target.value }))}
            />
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={handleSave} className="bg-success hover:bg-success/90 text-success-foreground">
            <UserPlus className="w-4 h-4 mr-1" />
            {editId ? 'Atualizar' : 'Salvar'} Cliente
          </Button>
          {editId && (
            <Button variant="outline" onClick={() => { setForm(emptyCliente); setEditId(null); }}>
              Cancelar
            </Button>
          )}
        </div>
      </div>

      <div className="bg-card rounded-xl shadow-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-secondary">
              <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Nome</th>
              <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Tipo</th>
              <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground hidden md:table-cell">CPF/CNPJ</th>
              <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground hidden lg:table-cell">Telefone</th>
              <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground hidden lg:table-cell">E-mail</th>
              <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Ações</th>
            </tr>
          </thead>
          <tbody>
            {clientes.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhum cliente cadastrado</td></tr>
            ) : clientes.map(cli => (
              <tr key={cli.id} className="border-b border-border/50 hover:bg-muted/30">
                <td className="p-3 font-medium">{cli.nome}</td>
                <td className="p-3">{cli.tipo}</td>
                <td className="p-3 hidden md:table-cell">{cli.documento}</td>
                <td className="p-3 hidden lg:table-cell">{cli.telefone}</td>
                <td className="p-3 hidden lg:table-cell">{cli.email}</td>
                <td className="p-3 flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => handleEdit(cli)}>
                    <Pencil className="w-3 h-3" />
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDelete(cli.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
