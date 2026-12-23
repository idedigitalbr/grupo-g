-- Parceiro e colaborador passam a ter cadastro próprio (perfil ligado à conta) e aprovação da equipe G+.
ALTER TABLE "user" ADD COLUMN "partnerSlug" TEXT;
ALTER TABLE "user" ADD COLUMN "employeeSlug" TEXT;

-- Contas de demonstração (parceiro@ e colaborador@): o parceiro vira dono do "Café Exemplo" (PAR-01, que já existe na lista de
-- parceiros de exemplo) e o colaborador ganha um cadastro aprovado. Texto ilustrativo, sem dados reais. Mesma carga de src/lib/seed.ts.
UPDATE "record" r
SET "ownerId" = u."id",
    "data" = r."data" || '{"name":"Café Exemplo","category":"Cafeteria","status":"Ativo","origin":"demonstração","benefits":1,"redemptions":28,"description":"Cafeteria de demonstração do Clube de Parceiros G+: cafés coados, lanches leves e um espaço tranquilo para uma conversa rápida. Texto ilustrativo, a ser trocado pelos dados reais do estabelecimento.","rep":"Responsável de demonstração","phone":"(91) 90000-0000","contactEmail":"parceiro@gplus.local","instagram":"@cafeexemplo","address":"Endereço a confirmar","place":"Belém · PA","logo":"assets/img/stitch/photo-05.webp","img":"assets/img/stitch/photo-05.webp","offerName":"Café cortesia","offerRule":"Um café coado por visita, mediante apresentação do código ativo.","offerMonths":"12"}'::jsonb
FROM "user" u
WHERE u."email" = 'parceiro@gplus.local' AND u."role" = 'PARCEIRO' AND u."partnerSlug" IS NULL
  AND r."collection" = 'partners' AND r."key" = 'PAR-01' AND r."deletedAt" IS NULL;

UPDATE "user" SET "partnerSlug" = 'PAR-01'
WHERE "email" = 'parceiro@gplus.local' AND "role" = 'PARCEIRO' AND "partnerSlug" IS NULL
  AND EXISTS (SELECT 1 FROM "record" r WHERE r."collection" = 'partners' AND r."key" = 'PAR-01' AND r."ownerId" = "user"."id");

INSERT INTO "record" ("id", "collection", "key", "ownerId", "data", "createdAt", "updatedAt")
SELECT md5('employees:' || u."id"), 'employees', 'colaborador-demonstracao', u."id",
       '{"id":"colaborador-demonstracao","name":"Colaborador G+ (demonstração)","company":"Grupo G (demonstração)","jobTitle":"Atendimento","corporateEmail":"colaborador@gplus.local","phone":"(91) 90000-0000","employeeId":"DEMO-001","status":"Aprovado","origin":"demonstração"}'::jsonb,
       now(), now()
FROM "user" u
WHERE u."email" = 'colaborador@gplus.local' AND u."role" = 'COLABORADOR' AND u."employeeSlug" IS NULL
ON CONFLICT ("collection", "key") DO NOTHING;

UPDATE "user" SET "employeeSlug" = 'colaborador-demonstracao'
WHERE "email" = 'colaborador@gplus.local' AND "role" = 'COLABORADOR' AND "employeeSlug" IS NULL
  AND EXISTS (SELECT 1 FROM "record" r WHERE r."collection" = 'employees' AND r."key" = 'colaborador-demonstracao' AND r."ownerId" = "user"."id");

-- Contas de parceiro e colaborador que já existiam (dadas pela equipe) ganham um perfil já aprovado,
-- para continuarem entrando no painel sem refazer o cadastro. Registro novo por conta: nada é apagado nem sobrescrito.
INSERT INTO "record" ("id", "collection", "key", "ownerId", "data", "createdAt", "updatedAt")
SELECT md5('partners:' || u."id"), 'partners', 'parceiro-' || substr(md5(u."id"), 1, 8), u."id",
       jsonb_build_object('name', u."name", 'category', 'Serviços', 'status', 'Ativo', 'origin', 'convite',
                          'contactEmail', u."email", 'benefits', 0, 'redemptions', 0, 'place', 'Belém · PA'),
       now(), now()
FROM "user" u
WHERE u."role" = 'PARCEIRO' AND u."partnerSlug" IS NULL
ON CONFLICT ("collection", "key") DO NOTHING;

UPDATE "user" SET "partnerSlug" = 'parceiro-' || substr(md5("id"), 1, 8)
WHERE "role" = 'PARCEIRO' AND "partnerSlug" IS NULL;

INSERT INTO "record" ("id", "collection", "key", "ownerId", "data", "createdAt", "updatedAt")
SELECT md5('employees:' || u."id"), 'employees', 'colaborador-' || substr(md5(u."id"), 1, 8), u."id",
       jsonb_build_object('name', u."name", 'company', 'A confirmar', 'status', 'Aprovado', 'origin', 'convite',
                          'corporateEmail', u."email"),
       now(), now()
FROM "user" u
WHERE u."role" = 'COLABORADOR' AND u."employeeSlug" IS NULL
ON CONFLICT ("collection", "key") DO NOTHING;

UPDATE "user" SET "employeeSlug" = 'colaborador-' || substr(md5("id"), 1, 8)
WHERE "role" = 'COLABORADOR' AND "employeeSlug" IS NULL;
