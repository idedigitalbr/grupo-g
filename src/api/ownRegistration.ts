/* eslint-disable @typescript-eslint/no-explicit-any -- registros do banco, sem esquema fixo */
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './client';
import { isApiConfigured } from './config';
import { useSession } from './session';

/*
 * Cadastro do parceiro (estabelecimento) e do colaborador (vínculo) logado: lê e grava direto no banco
 * (GET e PATCH /api/v1/partners|employees/<id>). O servidor só aceita o dono do cadastro e só os campos de
 * apresentação; a situação da aprovação (status) é da equipe G+.
 */
export type RegistrationCollection = 'partners' | 'employees';

export type OwnRegistration = { collection: RegistrationCollection; slug: string; record: Record<string, any> | null; loading: boolean; error: string; reload: () => void };

/** O cadastro da conta logada; `slug` é `null` na demonstração, sem login ou quando o perfil não é do tipo. */
export function useOwnRegistration(collection: RegistrationCollection): OwnRegistration {
  const slug = useSession((state) => {
    if (state.status !== 'authenticated' || !state.user) return null;
    if (collection === 'partners') return state.user.role === 'PARCEIRO' ? state.user.partnerSlug ?? null : null;
    return state.user.role === 'COLABORADOR' ? state.user.employeeSlug ?? null : null;
  });
  const [record, setRecord] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(!!slug);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!slug || !isApiConfigured()) return;
    let alive = true;
    apiFetch<Record<string, any>>(`/api/v1/${collection}/${encodeURIComponent(slug)}`)
      .then((data) => { if (alive) { setRecord(data); setError(''); } })
      .catch((failure: unknown) => { if (alive) setError(failure instanceof Error ? failure.message : 'Não foi possível carregar o cadastro.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [collection, slug, tick]);

  return { collection, slug: slug ?? '', record, loading, error, reload };
}

/** Salva só os campos enviados no cadastro próprio e devolve o registro novo. */
export async function saveOwnRegistration(collection: RegistrationCollection, slug: string, patch: Record<string, string>): Promise<Record<string, any>> {
  return apiFetch<Record<string, any>>(`/api/v1/${collection}/${encodeURIComponent(slug)}`, { method: 'PATCH', body: patch });
}
