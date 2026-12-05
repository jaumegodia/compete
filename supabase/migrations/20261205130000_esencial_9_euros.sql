-- F1.1 · Esencial a 9 €/mes y 90 €/año (reunión con Mario del 1 dic).
-- Los precios de Stripe se enlazan aparte (stripe_price_monthly / stripe_price_yearly) cuando existan.
update public.plans
set monthly_eur = 9,
    yearly_eur = 90
where id = 'basic';
