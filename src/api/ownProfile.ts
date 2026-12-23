/* eslint-disable @typescript-eslint/no-explicit-any -- registros do banco, sem esquema fixo */
import { useDemoStore } from '@/stores/demoStore';
import { apiFetch } from './client';
import { useSession } from './session';

/*
 * Perfil público do arquiteto logado: lê da cópia que a API entregou (dbProfessionals) e grava direto no banco
 * (PATCH /api/v1/professionals/<id>). O servidor só aceita o dono do perfil e só os campos de apresentação.
 * Depois de gravar, a cópia local é trocada na hora: /profissionais e o perfil público já mostram o novo texto.
 */

export type OwnProfessional = { slug: string; record: Record<string, any> };

/** Campos que o arquiteto edita (os mesmos aceitos pelo servidor em server/src/lib/profile.ts). */
export type ProfessionalPatch = Partial<Record<'name' | 'role' | 'specialty' | 'description' | 'about' | 'place' | 'phone' | 'contactEmail' | 'instagram' | 'cau' | 'img' | 'cover', string>> & { services?: { title: string; note: string }[] };

/** O perfil do arquiteto com conta real; `null` na demonstração, sem login ou para outros perfis. */
export function useOwnProfessional(): OwnProfessional | null {
  const slug = useSession((state) => (state.status === 'authenticated' && state.user?.role === 'ARQUITETO' ? state.user.professionalSlug : null));
  useDemoStore((state) => state.version);
  if (!slug) return null;
  const record = ((useDemoStore.getState().data.dbProfessionals ?? []) as any[]).find((item) => item.id === slug);
  return record ? { slug, record } : null;
}

export async function saveOwnProfessional(slug: string, patch: ProfessionalPatch): Promise<void> {
  const saved = await apiFetch<Record<string, any>>(`/api/v1/professionals/${encodeURIComponent(slug)}`, { method: 'PATCH', body: patch });
  const { _meta, ...fields } = saved;
  const store = useDemoStore.getState();
  const list = (store.data.dbProfessionals ?? []) as any[];
  store.data.dbProfessionals = list.map((item) => (item.id === slug ? { ...item, ...fields, verified: _meta?.verified ?? item.verified } : item));
  store.commit();
}

/** Projetos do portfólio de um perfil: os que ele criou e, só no perfil de demonstração da Marina, os de exemplo sem dono. */
export function projectsOf<T extends { professionalId?: string }>(slug: string, projects: T[]): T[] {
  return projects.filter((item) => item.professionalId === slug || (slug === DEMO_PORTFOLIO_OWNER && !item.professionalId));
}
const DEMO_PORTFOLIO_OWNER = 'marina-cavalcante';
