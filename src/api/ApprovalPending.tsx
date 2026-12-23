import { Button } from '@/components/ui/button';
import { Clock3, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useSession } from './session';

/*
 * Parceiro e colaborador cadastrados esperam a aprovação da equipe G+. Enquanto isso, o painel não abre
 * (o servidor também só deixa a pessoa ver o próprio cadastro) e esta tela mostra em que pé está o pedido.
 */
const COPY: Record<string, { title: string; text: string; bad?: boolean }> = {
  'Em análise': { title: 'Cadastro em análise', text: 'A equipe G+ recebeu o seu cadastro e está conferindo os dados. Assim que for aprovado, o seu painel abre aqui. Você não precisa enviar nada de novo.' },
  Pendente: { title: 'Cadastro em análise', text: 'A equipe G+ recebeu o seu cadastro e está conferindo os dados. Assim que for aprovado, o seu painel abre aqui.' },
  Recusado: { title: 'Cadastro não aprovado', text: 'A equipe G+ não aprovou este cadastro. Fale com a equipe pelo canal de atendimento para entender o motivo e corrigir os dados.', bad: true },
  Suspenso: { title: 'Cadastro suspenso', text: 'O acesso deste cadastro está suspenso pela equipe G+. Fale com a equipe pelo canal de atendimento para reativar.', bad: true },
};

export default function ApprovalPending({ kind }: { kind: 'PARCEIRO' | 'COLABORADOR' }) {
  const user = useSession((state) => state.user);
  const refreshUser = useSession((state) => state.refreshUser);
  const logout = useSession((state) => state.logout);
  const [busy, setBusy] = useState(false);
  const status = user?.approval?.status ?? 'Em análise';
  const copy = COPY[status] ?? COPY['Em análise'];
  const what = kind === 'PARCEIRO' ? 'estabelecimento' : 'pedido de acesso';
  const Icon = copy.bad ? ShieldAlert : Clock3;

  return <div className="onb-page" data-testid="approval-pending">
    <div className="onb-wait" role="status" aria-live="polite">
      <span className="onb-done-icon" aria-hidden="true"><Icon size={30} strokeWidth={2} /></span>
      <p className="onb-kicker">{kind === 'PARCEIRO' ? 'Clube de Parceiros G+' : 'Benefícios para colaboradores'}</p>
      <h1 className="onb-title">{copy.title}</h1>
      <p className="onb-sub">Olá, {user?.name?.split(' ')[0] ?? ''}. Seu {what}: <strong data-testid="approval-status">{status}</strong>.</p>
      <p className="onb-sub">{copy.text}</p>
      <div className="onb-wait-actions">
        <Button type="button" disabled={busy} onClick={() => { setBusy(true); void refreshUser().finally(() => setBusy(false)); }}>{busy ? 'Conferindo…' : 'Atualizar situação'}</Button>
        <Button type="button" variant="outline" onClick={() => void logout()}>Sair da conta</Button>
      </div>
    </div>
  </div>;
}
