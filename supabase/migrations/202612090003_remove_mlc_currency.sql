update public.listings set currency = 'CUP' where currency = 'MLC';
alter table public.listings drop constraint if exists listings_currency_check;
alter table public.listings add constraint listings_currency_check check (currency in ('CUP', 'USD'));
