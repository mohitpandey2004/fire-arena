-- ========================================================================
-- FIRE ARENA - ESPORTS TOURNAMENT WEB APP & PWA
-- PRODUCTION DATABASE SCHEMA & SECURITY POLICIES (PHASE 1 - PHASE 7)
-- ========================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================================================
-- 1. PROFILES & USERS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE,
    full_name TEXT,
    in_game_name TEXT UNIQUE,
    free_fire_uid TEXT UNIQUE,
    upi_id TEXT,
    avatar_url TEXT DEFAULT 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150',
    role TEXT DEFAULT 'player' CHECK (role IN ('player', 'admin', 'moderator')),
    is_vip BOOLEAN DEFAULT FALSE,
    vip_tier TEXT DEFAULT 'none' CHECK (vip_tier IN ('none', 'gold', 'pro')),
    vip_expires_at TIMESTAMPTZ,
    matches_played INT DEFAULT 0,
    total_kills INT DEFAULT 0,
    total_wins INT DEFAULT 0,
    referral_code TEXT UNIQUE,
    referred_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 2. FREE FIRE UID BLACKLIST (PERMANENT BAN SYSTEM)
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.uid_blacklist (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    free_fire_uid TEXT UNIQUE NOT NULL,
    banned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    banned_username TEXT,
    reason TEXT NOT NULL,
    banned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    banned_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prevent blacklisted UID from being saved into profiles
CREATE OR REPLACE FUNCTION public.check_uid_blacklist()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.uid_blacklist WHERE free_fire_uid = NEW.free_fire_uid) THEN
        RAISE EXCEPTION 'This Free Fire UID (%) is permanently blacklisted for cheating or fraud.', NEW.free_fire_uid;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_check_uid_blacklist ON public.profiles;
CREATE TRIGGER trigger_check_uid_blacklist
BEFORE INSERT OR UPDATE OF free_fire_uid ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.check_uid_blacklist();

-- ========================================================================
-- 3. 3-BALANCE WALLETS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    deposit_balance NUMERIC(10, 2) DEFAULT 0.00 CHECK (deposit_balance >= 0),
    winning_balance NUMERIC(10, 2) DEFAULT 0.00 CHECK (winning_balance >= 0),
    bonus_balance NUMERIC(10, 2) DEFAULT 0.00 CHECK (bonus_balance >= 0),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 4. TRANSACTIONS AUDIT LEDGER
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'match_entry', 'match_winning', 'pvp_entry', 'pvp_winning', 'bonus_reward', 'refund', 'vip_purchase')),
    wallet_type TEXT NOT NULL CHECK (wallet_type IN ('deposit', 'winning', 'bonus', 'mixed')),
    amount NUMERIC(10, 2) NOT NULL,
    status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'completed')),
    description TEXT,
    reference_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 5. MANUAL UPI DEPOSITS (ANTI-FRAUD 12-DIGIT UTR)
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.deposits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 10),
    utr_number VARCHAR(12) NOT NULL UNIQUE, -- STRICT ANTI-FRAUD UNIQUE CONSTRAINT
    screenshot_url TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 6. WITHDRAWAL REQUESTS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.withdrawals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 50),
    upi_id TEXT NOT NULL,
    is_vip_priority BOOLEAN DEFAULT FALSE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'rejected')),
    payout_ref TEXT,
    rejection_reason TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 7. TOURNAMENTS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.tournaments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    game_mode TEXT NOT NULL CHECK (game_mode IN ('Solo', 'Duo', 'Squad', 'Clash Squad 1v1', 'Clash Squad 4v4', 'Lone Wolf')),
    map_name TEXT NOT NULL CHECK (map_name IN ('Bermuda', 'Kalahari', 'Purgatory', 'Alpine', 'Nexterra')),
    entry_fee NUMERIC(10, 2) DEFAULT 0.00,
    prize_pool NUMERIC(10, 2) NOT NULL,
    per_kill_reward NUMERIC(10, 2) DEFAULT 0.00,
    max_slots INT DEFAULT 48,
    joined_slots INT DEFAULT 0 CHECK (joined_slots <= max_slots),
    status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'result_pending', 'completed', 'cancelled')),
    match_time TIMESTAMPTZ NOT NULL,
    room_id TEXT,
    room_password TEXT,
    room_unlocked_at TIMESTAMPTZ,
    youtube_live_url TEXT,
    rules TEXT DEFAULT 'Strict mobile only. Emulators, iPad, and script hacks are strictly banned.',
    banner_url TEXT,
    is_vip_only BOOLEAN DEFAULT FALSE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 8. TOURNAMENT REGISTRATIONS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.tournament_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    slot_number INT,
    team_name TEXT,
    teammate_details JSONB DEFAULT '[]'::jsonb,
    kills INT DEFAULT 0,
    placement_rank INT,
    winning_cash_earned NUMERIC(10, 2) DEFAULT 0.00,
    status TEXT DEFAULT 'registered' CHECK (status IN ('registered', 'played', 'disqualified', 'refunded')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tournament_id, user_id)
);

-- ========================================================================
-- 9. OPEN PVP CHALLENGES (1v1 / 4v4 ESCROW)
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.pvp_challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    challenger_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    opponent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    game_mode TEXT DEFAULT '1v1 Desert Eagle',
    entry_fee NUMERIC(10, 2) NOT NULL CHECK (entry_fee >= 10),
    total_pot NUMERIC(10, 2) NOT NULL,
    winner_payout NUMERIC(10, 2) NOT NULL, -- 90%
    platform_commission NUMERIC(10, 2) NOT NULL, -- 10%
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'in_progress', 'result_submitted', 'completed', 'disputed', 'cancelled')),
    winner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    result_proof_url TEXT,
    room_details TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 10. GUILDS & CLAN WARS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.guilds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    tag VARCHAR(6) NOT NULL,
    logo_url TEXT,
    leader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_trophies INT DEFAULT 0,
    seasonal_wins INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.guild_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
    user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member' CHECK (role IN ('leader', 'officer', 'member')),
    joined_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 11. HACKER DISPUTES & MATCH REPORTS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.hacker_disputes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id UUID REFERENCES public.tournaments(id) ON DELETE SET NULL,
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    accused_ign TEXT NOT NULL,
    accused_uid TEXT,
    cheat_type TEXT NOT NULL,
    description TEXT,
    proof_screenshot_url TEXT,
    video_timestamp TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'resolved_banned', 'dismissed')),
    admin_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================================
-- 12. DAILY CHECK-IN & SPIN REWARDS
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.daily_spins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    spin_date DATE DEFAULT CURRENT_DATE,
    reward_type TEXT NOT NULL CHECK (reward_type IN ('bonus_cash', 'free_ticket')),
    reward_amount NUMERIC(10, 2) DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, spin_date)
);

-- ========================================================================
-- 13. AUTOMATED USER REGISTRATION TRIGGER
-- ========================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    gen_referral TEXT;
BEGIN
    gen_referral := SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 8);

    INSERT INTO public.profiles (
        id,
        email,
        full_name,
        in_game_name,
        free_fire_uid,
        referral_code,
        role
    ) VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Player_' || SUBSTRING(NEW.id::TEXT FROM 1 FOR 6)),
        COALESCE(NEW.raw_user_meta_data->>'in_game_name', 'Player_' || SUBSTRING(NEW.id::TEXT FROM 1 FOR 6)),
        NEW.raw_user_meta_data->>'free_fire_uid',
        gen_referral,
        'player'
    );

    INSERT INTO public.wallets (
        user_id,
        deposit_balance,
        winning_balance,
        bonus_balance
    ) VALUES (
        NEW.id,
        0.00,
        0.00,
        10.00
    );

    INSERT INTO public.transactions (
        user_id,
        type,
        wallet_type,
        amount,
        status,
        description
    ) VALUES (
        NEW.id,
        'bonus_reward',
        'bonus',
        10.00,
        'completed',
        'Signup Welcome Bonus Cash'
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- ========================================================================
-- 14. ATOMIC TOURNAMENT JOINING PROCEDURE
-- ========================================================================
CREATE OR REPLACE FUNCTION public.join_tournament_atomic(
    p_tournament_id UUID,
    p_user_id UUID,
    p_team_name TEXT DEFAULT NULL,
    p_teammate_details JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB AS $$
DECLARE
    v_entry_fee NUMERIC(10, 2);
    v_max_slots INT;
    v_joined_slots INT;
    v_status TEXT;
    v_is_vip_only BOOLEAN;
    v_is_vip BOOLEAN;
    v_deposit_bal NUMERIC(10, 2);
    v_winning_bal NUMERIC(10, 2);
    v_bonus_bal NUMERIC(10, 2);
    v_bonus_to_use NUMERIC(10, 2) := 0.00;
    v_deposit_to_use NUMERIC(10, 2) := 0.00;
    v_winning_to_use NUMERIC(10, 2) := 0.00;
    v_remaining_fee NUMERIC(10, 2);
    v_new_slot INT;
BEGIN
    IF EXISTS (SELECT 1 FROM public.tournament_registrations WHERE tournament_id = p_tournament_id AND user_id = p_user_id) THEN
        RETURN jsonb_build_object('success', false, 'error', 'You are already registered for this tournament.');
    END IF;

    SELECT entry_fee, max_slots, joined_slots, status, is_vip_only
    INTO v_entry_fee, v_max_slots, v_joined_slots, v_status, v_is_vip_only
    FROM public.tournaments
    WHERE id = p_tournament_id
    FOR UPDATE;

    IF v_status != 'upcoming' THEN
        RETURN jsonb_build_object('success', false, 'error', 'This tournament is no longer open for registration.');
    END IF;

    IF v_joined_slots >= v_max_slots THEN
        RETURN jsonb_build_object('success', false, 'error', 'Match slots are full.');
    END IF;

    IF v_is_vip_only THEN
        SELECT is_vip INTO v_is_vip FROM public.profiles WHERE id = p_user_id;
        IF NOT v_is_vip THEN
            RETURN jsonb_build_object('success', false, 'error', 'This tournament is strictly reserved for VIP Pass members.');
        END IF;
    END IF;

    IF v_entry_fee > 0 THEN
        SELECT deposit_balance, winning_balance, bonus_balance
        INTO v_deposit_bal, v_winning_bal, v_bonus_bal
        FROM public.wallets
        WHERE user_id = p_user_id
        FOR UPDATE;

        v_bonus_to_use := LEAST(v_bonus_bal, LEAST(5.00, v_entry_fee * 0.10));
        v_remaining_fee := v_entry_fee - v_bonus_to_use;

        IF v_deposit_bal >= v_remaining_fee THEN
            v_deposit_to_use := v_remaining_fee;
            v_remaining_fee := 0;
        ELSE
            v_deposit_to_use := v_deposit_bal;
            v_remaining_fee := v_remaining_fee - v_deposit_to_use;
        END IF;

        IF v_remaining_fee > 0 THEN
            IF v_winning_bal >= v_remaining_fee THEN
                v_winning_to_use := v_remaining_fee;
                v_remaining_fee := 0;
            ELSE
                RETURN jsonb_build_object('success', false, 'error', 'Insufficient total wallet balance.');
            END IF;
        END IF;

        UPDATE public.wallets
        SET deposit_balance = deposit_balance - v_deposit_to_use,
            winning_balance = winning_balance - v_winning_to_use,
            bonus_balance = bonus_balance - v_bonus_to_use,
            updated_at = NOW()
        WHERE user_id = p_user_id;

        INSERT INTO public.transactions (
            user_id,
            type,
            wallet_type,
            amount,
            status,
            description,
            reference_id
        ) VALUES (
            p_user_id,
            'match_entry',
            'mixed',
            v_entry_fee,
            'completed',
            'Entry fee for tournament ' || p_tournament_id::TEXT,
            p_tournament_id::TEXT
        );
    END IF;

    v_new_slot := v_joined_slots + 1;

    INSERT INTO public.tournament_registrations (
        tournament_id,
        user_id,
        slot_number,
        team_name,
        teammate_details,
        status
    ) VALUES (
        p_tournament_id,
        p_user_id,
        v_new_slot,
        p_team_name,
        p_teammate_details,
        'registered'
    );

    UPDATE public.tournaments
    SET joined_slots = joined_slots + 1
    WHERE id = p_tournament_id;

    RETURN jsonb_build_object('success', true, 'slot_number', v_new_slot);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================================================
-- 15. ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uid_blacklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pvp_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guilds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hacker_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_spins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles Policies
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
DROP POLICY IF EXISTS "Admins have full access to profiles" ON public.profiles;
CREATE POLICY "Admins have full access to profiles" ON public.profiles FOR ALL USING (public.is_admin());

-- Blacklist Policies
DROP POLICY IF EXISTS "Everyone can check blacklist" ON public.uid_blacklist;
CREATE POLICY "Everyone can check blacklist" ON public.uid_blacklist FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can manage blacklist" ON public.uid_blacklist;
CREATE POLICY "Admins can manage blacklist" ON public.uid_blacklist FOR ALL USING (public.is_admin());

-- Wallets Policies
DROP POLICY IF EXISTS "Users can view their own wallet" ON public.wallets;
CREATE POLICY "Users can view their own wallet" ON public.wallets FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all wallets" ON public.wallets;
CREATE POLICY "Admins can view all wallets" ON public.wallets FOR ALL USING (public.is_admin());

-- Transactions Policies
DROP POLICY IF EXISTS "Users can view their own transactions" ON public.transactions;
CREATE POLICY "Users can view their own transactions" ON public.transactions FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all transactions" ON public.transactions;
CREATE POLICY "Admins can view all transactions" ON public.transactions FOR ALL USING (public.is_admin());

-- Deposits Policies
DROP POLICY IF EXISTS "Users can submit deposits" ON public.deposits;
CREATE POLICY "Users can submit deposits" ON public.deposits FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view their own deposits" ON public.deposits;
CREATE POLICY "Users can view their own deposits" ON public.deposits FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can review and approve deposits" ON public.deposits;
CREATE POLICY "Admins can review and approve deposits" ON public.deposits FOR ALL USING (public.is_admin());

-- Withdrawals Policies
DROP POLICY IF EXISTS "Users can submit withdrawals" ON public.withdrawals;
CREATE POLICY "Users can submit withdrawals" ON public.withdrawals FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view their own withdrawals" ON public.withdrawals;
CREATE POLICY "Users can view their own withdrawals" ON public.withdrawals FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can review and update withdrawals" ON public.withdrawals;
CREATE POLICY "Admins can review and update withdrawals" ON public.withdrawals FOR ALL USING (public.is_admin());

-- Tournaments Policies
DROP POLICY IF EXISTS "Tournaments are viewable by everyone" ON public.tournaments;
CREATE POLICY "Tournaments are viewable by everyone" ON public.tournaments FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can create, edit, and delete tournaments" ON public.tournaments;
CREATE POLICY "Admins can create, edit, and delete tournaments" ON public.tournaments FOR ALL USING (public.is_admin());

-- Tournament Registrations Policies
DROP POLICY IF EXISTS "Registrations viewable by everyone" ON public.tournament_registrations;
CREATE POLICY "Registrations viewable by everyone" ON public.tournament_registrations FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can register themselves" ON public.tournament_registrations;
CREATE POLICY "Users can register themselves" ON public.tournament_registrations FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can update results" ON public.tournament_registrations;
CREATE POLICY "Admins can update results" ON public.tournament_registrations FOR ALL USING (public.is_admin());

-- PvP Challenges Policies
DROP POLICY IF EXISTS "PvP challenges viewable by everyone" ON public.pvp_challenges;
CREATE POLICY "PvP challenges viewable by everyone" ON public.pvp_challenges FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can create and accept PvP challenges" ON public.pvp_challenges;
CREATE POLICY "Users can create and accept PvP challenges" ON public.pvp_challenges FOR ALL USING (auth.uid() IN (challenger_id, opponent_id));
DROP POLICY IF EXISTS "Admins can moderate PvP challenges" ON public.pvp_challenges;
CREATE POLICY "Admins can moderate PvP challenges" ON public.pvp_challenges FOR ALL USING (public.is_admin());

-- Guilds Policies
DROP POLICY IF EXISTS "Guilds viewable by everyone" ON public.guilds;
CREATE POLICY "Guilds viewable by everyone" ON public.guilds FOR SELECT USING (true);
DROP POLICY IF EXISTS "Guild members viewable by everyone" ON public.guild_members;
CREATE POLICY "Guild members viewable by everyone" ON public.guild_members FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can join or leave guilds" ON public.guild_members;
CREATE POLICY "Users can join or leave guilds" ON public.guild_members FOR ALL USING (auth.uid() = user_id);

-- Disputes Policies
DROP POLICY IF EXISTS "Users can file disputes" ON public.hacker_disputes;
CREATE POLICY "Users can file disputes" ON public.hacker_disputes FOR INSERT WITH CHECK (auth.uid() = reporter_id);
DROP POLICY IF EXISTS "Users can view their own disputes" ON public.hacker_disputes;
CREATE POLICY "Users can view their own disputes" ON public.hacker_disputes FOR SELECT USING (auth.uid() = reporter_id);
DROP POLICY IF EXISTS "Admins can review and resolve disputes" ON public.hacker_disputes;
CREATE POLICY "Admins can review and resolve disputes" ON public.hacker_disputes FOR ALL USING (public.is_admin());

-- Daily Spins Policies
DROP POLICY IF EXISTS "Users can view and spin daily rewards" ON public.daily_spins;
CREATE POLICY "Users can view and spin daily rewards" ON public.daily_spins FOR ALL USING (auth.uid() = user_id);
