-- 06_geo.sql — position approximative des clients : centre de la commune de leur code postal.
-- Les adresses du jeu de données sont fictives et sans GPS : on géocode le code postal seulement,
-- via l'API officielle geo.api.gouv.fr (communes?codePostal=XXXXX&fields=nom,centre), une fois.
-- Paris et Lyon : centre de l'arrondissement municipal (type=arrondissement-municipal), plus fin que la commune.
-- Table remplie par un script ponctuel (psycopg), pas par le CSV loader : « if not exists » la préserve.

create table if not exists brevane.postal_geo (
  postal_code text primary key,
  commune     text,
  lat         numeric(9,6),
  lon         numeric(9,6)
);

alter table brevane.postal_geo enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on brevane.postal_geo from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on brevane.postal_geo from authenticated; end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant select, insert, update, delete on brevane.postal_geo to service_role; end if;
end $$;
