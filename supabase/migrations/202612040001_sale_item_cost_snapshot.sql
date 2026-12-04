-- ABS KANO LTD: preserve item cost at the time each sale is recorded.
-- Existing rows are backfilled from the current product cost; future rows
-- capture the product cost automatically before inventory is reduced.
begin;

alter table public.sale_items
  add column if not exists unit_cost numeric(14,2);

update public.sale_items si
set unit_cost = coalesce(p.cost_price, 0)
from public.products p
where p.id = si.product_id
  and si.unit_cost is null;

create or replace function public.capture_sale_item_unit_cost()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  select coalesce(p.cost_price, 0)
    into new.unit_cost
  from public.products p
  where p.id = new.product_id;

  if not found then
    raise exception 'Product not found when capturing sale item cost';
  end if;

  return new;
end;
$$;

drop trigger if exists capture_sale_item_unit_cost on public.sale_items;

create trigger capture_sale_item_unit_cost
before insert on public.sale_items
for each row
execute function public.capture_sale_item_unit_cost();

notify pgrst, 'reload schema';
commit;
