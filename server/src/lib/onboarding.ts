import { z } from 'zod';
import type { Prisma, Role } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import type { Actor } from '@/lib/actor';
import { ApiError, badRequest, forbidden } from '@/lib/errors';
import { audit } from '@/lib/audit';
import { PENDING_STATUS } from '@/lib/approval';

/*
 * Cadastro por tipo de conta e cadastro obrigatório do primeiro acesso.
 *
 *  1. Quem cria a conta pelo site sempre nasce CLIENTE (o campo `role` do login não aceita entrada pública).
 *  2. Logo depois escolhe o tipo: só CLIENTE -> ARQUITETO, LOJISTA, PARCEIRO ou COLABORADOR, e só enquanto não tem
 *     loja nem perfil. A administração nunca sai daqui: é dada pela equipe G+ (PATCH /admin/users/{id}).
 *  3. Os quatro só usam o painel depois de preencher o cadastro (`onboarding.required` em /me).
 *     Ao concluir, o servidor cria a loja, o perfil, o estabelecimento ou o vínculo (a conta vira dona) e liga a conta a ele.
 *     Loja e arquiteto entram direto na vitrine e o selo "Verificado" aparece sozinho (conta ativa ligada ao registro).
 *  4. Parceiro e colaborador nascem "Em análise": a equipe G+ aprova ou recusa (approval.ts). Parceiro só publica
 *     vantagens depois de aprovado; a vantagem que ele descreve no cadastro vira a primeira vantagem do Clube na aprovação (flows.ts).
 *     Colaborador só vê os benefícios depois de aprovado (o vínculo com a empresa é conferido pela equipe).
 */

export const SELF_SERVICE_TYPES = ['ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR'] as const;
export type SelfServiceType = (typeof SELF_SERVICE_TYPES)[number];

/** Mesmas categorias dos filtros de /lojas (sem "Segmento a confirmar"). */
export const STORE_SEGMENTS = ['Móveis e planejados', 'Revestimentos', 'Pedras e mármores', 'Decoração', 'Iluminação', 'Vidros e esquadrias', 'Construção', 'Paisagismo'] as const;
export const PROFESSIONAL_ROLES = ['Arquiteto(a) e urbanista', 'Designer de interiores', 'Paisagista', 'Engenheiro(a) civil', 'Designer de mobiliário', 'Técnico(a) em edificações'] as const;
export const PROFESSIONAL_SPECIALTIES = ['Residencial', 'Comercial', 'Interiores', 'Reforma e retrofit', 'Paisagismo', 'Iluminação e luminotécnica', 'Consultoria'] as const;
/** Categorias do Clube de Parceiros (as mesmas dos parceiros e vantagens de exemplo). */
export const PARTNER_CATEGORIES = ['Gastronomia', 'Cafeteria', 'Bem-estar e academia', 'Saúde', 'Beleza', 'Educação', 'Serviços', 'Floricultura', 'Coworking', 'Lazer', 'Turismo', 'Hospedagem', 'Fotografia', 'Arte e cultura', 'Automotivo'] as const;
/** Por quanto tempo a primeira vantagem do parceiro vale depois de aprovada. */
export const OFFER_MONTHS = ['3', '6', '12'] as const;
export const REGISTRY_TYPES = ['CAU', 'CREA', 'CFT', 'Outro'] as const;
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'] as const;

export type OnboardingState = { required: boolean; type: SelfServiceType | null };

/** Quem ainda não tem o perfil do seu tipo (perfil do arquiteto, loja, estabelecimento ou vínculo) não terminou o cadastro obrigatório. */
export function onboardingState(actor: Pick<Actor, 'role' | 'storeSlug' | 'professionalSlug' | 'partnerSlug' | 'employeeSlug'>): OnboardingState {
  if (actor.role === 'ARQUITETO') return { required: !actor.professionalSlug, type: 'ARQUITETO' };
  if (actor.role === 'LOJISTA') return { required: !actor.storeSlug, type: 'LOJISTA' };
  if (actor.role === 'PARCEIRO') return { required: !actor.partnerSlug, type: 'PARCEIRO' };
  if (actor.role === 'COLABORADOR') return { required: !actor.employeeSlug, type: 'COLABORADOR' };
  return { required: false, type: null };
}

const typeBody = z.object({ type: z.enum(SELF_SERVICE_TYPES) }).strict();

/** Escolha do tipo de conta logo depois do cadastro. Nunca concede administração. */
export async function chooseAccountType(actor: Actor | null, body: unknown) {
  if (!actor || actor.keyId) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta para escolher o tipo.');
  const parsed = typeBody.safeParse(body);
  if (!parsed.success) throw badRequest('Escolha "ARQUITETO", "LOJISTA", "PARCEIRO" ou "COLABORADOR".', parsed.error.issues);
  const { type } = parsed.data;
  if (actor.role === type) return { role: type, onboarding: onboardingState({ ...actor, role: type }) };
  if (actor.role !== 'CLIENTE' || actor.storeSlug || actor.professionalSlug || actor.partnerSlug || actor.employeeSlug) {
    throw forbidden('O tipo da conta só pode ser escolhido por quem acabou de se cadastrar como cliente. Fale com a equipe G+ para mudar.');
  }
  await db.user.update({ where: { id: actor.id }, data: { role: type as Role } });
  await audit({ actor, action: 'account.type', summary: `Escolheu o tipo de conta ${type}`, meta: { de: actor.role, para: type } });
  return { role: type, onboarding: onboardingState({ ...actor, role: type }) };
}

/* ---------- validação dos dados ---------- */

const text = (label: string, min: number, max: number) =>
  z.string({ error: `Preencha ${label}.` }).trim().min(min, min <= 1 ? `Preencha ${label}.` : `${label[0].toUpperCase()}${label.slice(1)} precisa ter pelo menos ${min} caracteres.`).max(max, `${label[0].toUpperCase()}${label.slice(1)} passou de ${max} caracteres.`);

/** Foto enviada pelo site (data URL pequena), endereço https ou caminho do próprio site. Nada de javascript: nem outros esquemas. */
const IMAGE_RE = /^(data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s"'<>]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/[^\s"'<>]*|\/[\w./-]+|assets\/[\w./-]+)$/;
const image = (label: string) => z.string({ error: `Envie ${label}.` }).trim().max(180_000, `${label[0].toUpperCase()}${label.slice(1)} está grande demais.`).regex(IMAGE_RE, `Envie ${label} em PNG, JPG ou WebP.`);

const phone = z.string({ error: 'Informe um telefone ou WhatsApp.' }).trim().refine((v) => { const n = v.replace(/\D/g, ''); return n.length >= 10 && n.length <= 13; }, 'Informe o telefone com DDD.');
const instagram = z.string().trim().max(40).regex(/^$|^@?[\w.]{1,30}$/, 'Instagram inválido (ex.: @minhaloja).').optional().default('');
const optionalEmail = z.string().trim().max(120).regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'E-mail inválido.').optional().default('');
const city = text('a cidade', 2, 60);
const uf = z.enum(UFS, { error: 'Escolha o estado.' });

export const storeInput = z.object({
  name: text('o nome da loja', 2, 80),
  segment: z.enum(STORE_SEGMENTS, { error: 'Escolha a categoria da loja.' }),
  description: text('o texto sobre a loja', 40, 600),
  rep: text('o nome do responsável', 2, 80),
  phone,
  contactEmail: optionalEmail,
  instagram,
  address: text('o endereço', 5, 160),
  city,
  uf,
  logo: image('o logo da loja'),
  img: image('a foto da loja'),
}).strict();

/**
 * O que o lojista pode alterar na PRÓPRIA loja depois do cadastro (painel "Minha vitrine"). Qualquer outro campo
 * (nota, pontos, status, vínculo) é recusado: quem manda neles é a equipe G+.
 */
export const storeEditInput = z.object({
  name: text('o nome da loja', 2, 80),
  segment: z.enum(STORE_SEGMENTS, { error: 'Escolha a categoria da loja.' }),
  description: text('o texto sobre a loja', 40, 600),
  rep: text('o nome do responsável', 2, 80),
  phone,
  contactEmail: optionalEmail,
  instagram,
  address: text('o endereço', 5, 160),
  city: text('a cidade', 2, 80),
  whatsapp: phone,
  tagline: text('o slogan', 5, 120),
  hours: text('o horário de atendimento', 5, 120),
  logo: image('o logo da loja'),
  img: image('a foto da loja'),
}).partial().strict();

export const professionalInput = z.object({
  name: text('o nome', 2, 80),
  role: z.enum(PROFESSIONAL_ROLES, { error: 'Escolha a sua formação.' }),
  registryType: z.enum(REGISTRY_TYPES, { error: 'Escolha o conselho.' }),
  registryNumber: text('o número do registro', 3, 30),
  specialty: z.enum(PROFESSIONAL_SPECIALTIES, { error: 'Escolha a especialidade.' }),
  description: text('o texto sobre você', 40, 600),
  phone,
  contactEmail: optionalEmail,
  instagram,
  city,
  uf,
  img: image('a sua foto'),
  cover: image('a foto de capa'),
}).strict();

const requiredEmail = z.string({ error: 'Informe o e-mail.' }).trim().max(120).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Informe um e-mail válido.');

/** Estabelecimento do Clube de Parceiros: dados da empresa e a vantagem que ela oferece. */
export const partnerInput = z.object({
  name: text('o nome do estabelecimento', 2, 80),
  category: z.enum(PARTNER_CATEGORIES, { error: 'Escolha a categoria.' }),
  description: text('o texto sobre o estabelecimento', 40, 600),
  rep: text('o nome do responsável', 2, 80),
  phone,
  contactEmail: optionalEmail,
  instagram,
  address: text('o endereço', 5, 160),
  city,
  uf,
  logo: image('o logo'),
  img: image('a foto do estabelecimento'),
  offerName: text('o nome da vantagem', 3, 80),
  offerRule: text('a regra de uso da vantagem', 20, 300),
  offerMonths: z.enum(OFFER_MONTHS, { error: 'Escolha por quanto tempo a vantagem vale.' }),
}).strict();

/** Pedido de acesso do colaborador: quem é e a empresa a que está vinculado (a equipe G+ confere o vínculo). */
export const employeeInput = z.object({
  name: text('o nome completo', 2, 80),
  company: text('a empresa vinculada', 2, 80),
  jobTitle: text('o cargo ou setor', 2, 60),
  corporateEmail: requiredEmail,
  phone,
  employeeId: z.string().trim().max(30, 'A matrícula passou de 30 caracteres.').optional().default(''),
}).strict();

export type StoreInput = z.infer<typeof storeInput>;
export type ProfessionalInput = z.infer<typeof professionalInput>;

/* ---------- gravação ---------- */

export function slugify(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'perfil';
}

async function freeKey(tx: Prisma.TransactionClient, collection: 'stores' | 'professionals' | 'partners' | 'employees', name: string): Promise<string> {
  const base = slugify(name);
  for (let n = 0; n < 50; n += 1) {
    const key = n === 0 ? base : `${base}-${n + 1}`;
    if (!(await tx.record.findUnique({ where: { collection_key: { collection, key } }, select: { id: true } }))) return key;
  }
  throw new ApiError(409, 'nome_em_uso', 'Já existe um cadastro com esse nome. Acrescente algo ao nome (ex.: a cidade).');
}

/** Conclui o cadastro obrigatório: cria a loja ou o perfil, liga a conta a ele e devolve o endereço do painel. */
export async function completeOnboarding(actor: Actor | null, body: unknown) {
  if (!actor || actor.keyId) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta para concluir o cadastro.');
  const state = onboardingState(actor);
  if (!state.type) throw forbidden('Este tipo de conta não tem cadastro de perfil.');
  if (!state.required) throw new ApiError(409, 'cadastro_ja_concluido', 'O cadastro já foi concluído. Edite os dados pelo painel.');

  if (state.type === 'LOJISTA') {
    const parsed = storeInput.safeParse(body);
    if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? 'Confira os dados da loja.', parsed.error.issues);
    const v = parsed.data;
    const data = {
      name: v.name, segment: v.segment, rep: v.rep, instagram: v.instagram, img: v.img, logo: v.logo,
      city: `${v.city} · ${v.uf}`, address: v.address, phone: v.phone, contactEmail: v.contactEmail,
      status: 'Cadastro concluído', company: v.name, score: null, visits: 0, leads: 0, points: 0, description: v.description,
    };
    const slug = await db.$transaction(async (tx) => {
      const key = await freeKey(tx, 'stores', v.name);
      await tx.record.create({ data: { collection: 'stores', key, data: data as Prisma.InputJsonValue, ownerId: actor.id, storeSlug: key } });
      await tx.user.update({ where: { id: actor.id }, data: { storeSlug: key } });
      return key;
    });
    await audit({ actor, action: 'onboarding.complete', collection: 'stores', recordKey: slug, summary: `Concluiu o cadastro da loja ${slug}` });
    return { type: 'LOJISTA' as const, slug, onboarding: { required: false, type: 'LOJISTA' as const } };
  }

  if (state.type === 'PARCEIRO') {
    const parsed = partnerInput.safeParse(body);
    if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? 'Confira os dados do estabelecimento.', parsed.error.issues);
    const v = parsed.data;
    const data = {
      name: v.name, category: v.category, description: v.description, rep: v.rep, phone: v.phone, contactEmail: v.contactEmail, instagram: v.instagram,
      address: v.address, place: `${v.city} · ${v.uf}`, logo: v.logo, img: v.img,
      offerName: v.offerName, offerRule: v.offerRule, offerMonths: v.offerMonths,
      status: PENDING_STATUS, origin: 'autocadastro', requestedAt: new Date().toISOString(), benefits: 0, redemptions: 0,
    };
    const slug = await db.$transaction(async (tx) => {
      const key = await freeKey(tx, 'partners', v.name);
      await tx.record.create({ data: { collection: 'partners', key, data: data as Prisma.InputJsonValue, ownerId: actor.id, storeSlug: null } });
      await tx.user.update({ where: { id: actor.id }, data: { partnerSlug: key } });
      return key;
    });
    await audit({ actor, action: 'onboarding.complete', collection: 'partners', recordKey: slug, summary: `Enviou o cadastro do parceiro ${slug} para análise` });
    return { type: 'PARCEIRO' as const, slug, status: PENDING_STATUS, onboarding: { required: false, type: 'PARCEIRO' as const } };
  }

  if (state.type === 'COLABORADOR') {
    const parsed = employeeInput.safeParse(body);
    if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? 'Confira os dados do pedido.', parsed.error.issues);
    const v = parsed.data;
    const data = {
      name: v.name, company: v.company, jobTitle: v.jobTitle, corporateEmail: v.corporateEmail, phone: v.phone, employeeId: v.employeeId,
      status: PENDING_STATUS, origin: 'autocadastro', requestedAt: new Date().toISOString(),
    };
    const slug = await db.$transaction(async (tx) => {
      const key = await freeKey(tx, 'employees', v.name);
      await tx.record.create({ data: { collection: 'employees', key, data: data as Prisma.InputJsonValue, ownerId: actor.id, storeSlug: null } });
      await tx.user.update({ where: { id: actor.id }, data: { employeeSlug: key } });
      return key;
    });
    await audit({ actor, action: 'onboarding.complete', collection: 'employees', recordKey: slug, summary: `Enviou o pedido de acesso do colaborador ${slug} para análise` });
    return { type: 'COLABORADOR' as const, slug, status: PENDING_STATUS, onboarding: { required: false, type: 'COLABORADOR' as const } };
  }

  const parsed = professionalInput.safeParse(body);
  if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? 'Confira os dados do perfil.', parsed.error.issues);
  const v = parsed.data;
  const data = {
    name: v.name, role: v.role, place: `${v.city} · ${v.uf}`, specialty: v.specialty, description: v.description, projects: 0, score: '0',
    img: v.img, cover: v.cover, stars: 0, points: 0, cau: `${v.registryType} ${v.registryNumber}`,
    phone: v.phone, contactEmail: v.contactEmail, instagram: v.instagram,
  };
  const slug = await db.$transaction(async (tx) => {
    const key = await freeKey(tx, 'professionals', v.name);
    await tx.record.create({ data: { collection: 'professionals', key, data: data as Prisma.InputJsonValue, ownerId: actor.id, storeSlug: null } });
    await tx.user.update({ where: { id: actor.id }, data: { professionalSlug: key } });
    return key;
  });
  await audit({ actor, action: 'onboarding.complete', collection: 'professionals', recordKey: slug, summary: `Concluiu o cadastro do perfil ${slug}` });
  return { type: 'ARQUITETO' as const, slug, onboarding: { required: false, type: 'ARQUITETO' as const } };
}
