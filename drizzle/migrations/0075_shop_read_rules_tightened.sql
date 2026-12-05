DROP POLICY IF EXISTS "Shop items are readable" ON public.shop_items;
CREATE POLICY "Visible shop items are readable"
ON public.shop_items
FOR SELECT
TO authenticated
USING (NOT hidden AND status = 'live');

DROP POLICY IF EXISTS "Deals are readable" ON public.shop_deals;
CREATE POLICY "Current deals are readable"
ON public.shop_deals
FOR SELECT
TO authenticated
USING (deal_date BETWEEN (CURRENT_DATE - 1) AND (CURRENT_DATE + 1));