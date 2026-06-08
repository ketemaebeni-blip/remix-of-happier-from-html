CREATE OR REPLACE FUNCTION public.set_cake_availability(_cake_id integer, _available boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL OR NOT public.has_role(v_user, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can update cake availability' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.cake_availability (cake_id, available, updated_at, updated_by)
  VALUES (_cake_id, _available, now(), v_user)
  ON CONFLICT (cake_id) DO UPDATE
    SET available = EXCLUDED.available,
        updated_at = EXCLUDED.updated_at,
        updated_by = EXCLUDED.updated_by;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_cake_availability(integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_cake_availability(integer, boolean) TO authenticated, service_role;