import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

const STORAGE_KEY = 'cha_de_panela_proto_v5';
const CHANNEL_NAME = 'cha_de_panela_sync';

export const createInitialState = () => ({
  config: {
    eventName: 'Chá de Panela Yasmin e Lucas',
    pixKey: 'cha.panela@exemplo.com',
    pixReceiver: 'Yasmin & Lucas',
    keyPrice: 1,
    minKeysGoal: 20,
  },
  keyOrders: [
    { id: 'ord-1', guestName: 'Tia Márcia', qty: 5, status: 'approved', keys: [1, 2, 3, 4, 5], createdAt: Date.now() - 3600000 },
    { id: 'ord-2', guestName: 'Primo Gabriel', qty: 4, status: 'approved', keys: [6, 7, 8, 9], createdAt: Date.now() - 3200000 },
    { id: 'ord-3', guestName: 'Carla & Pedro', qty: 6, status: 'approved', keys: [10, 11, 12, 13, 14, 15], createdAt: Date.now() - 2800000 },
    { id: 'ord-4', guestName: 'João Vitor', qty: 5, status: 'approved', keys: [16, 17, 18, 19, 20], createdAt: Date.now() - 2400000 },
    { id: 'ord-5', guestName: 'Bia Souza', qty: 3, status: 'pending', keys: [], createdAt: Date.now() - 300000 },
  ],
  nextKeyNumber: 21,
  submissionsClosed: false,
  lockGame: {
    winningKey: null,
    testedKeys: [],
    currentTestingKey: null,
    lastResult: null,
    winnerRevealed: false,
  },
  pastaGuesses: [
    { id: 'g-1', guestName: 'Tia Márcia', guess: 500, createdAt: Date.now() - 3600000 },
    { id: 'g-2', guestName: 'Primo Gabriel', guess: 499, createdAt: Date.now() - 3500000 },
    { id: 'g-3', guestName: 'Carla & Pedro', guess: 498, createdAt: Date.now() - 3400000 },
    { id: 'g-7', guestName: 'Rafael Costa', guess: 524, createdAt: Date.now() - 3000000 },
    { id: 'g-8', guestName: 'Juliana Alves', guess: 547, createdAt: Date.now() - 2900000 },
    { id: 'g-9', guestName: 'Matheus Lima', guess: 563, createdAt: Date.now() - 2800000 },
    { id: 'g-10', guestName: 'Fernanda Dias', guess: 589, createdAt: Date.now() - 2700000 },
    { id: 'g-11', guestName: 'Rodrigo Melo', guess: 618, createdAt: Date.now() - 2600000 },
    { id: 'g-12', guestName: 'Patrícia Rocha', guess: 642, createdAt: Date.now() - 2500000 },
    { id: 'g-13', guestName: 'Diego Martins', guess: 415, createdAt: Date.now() - 2400000 },
    { id: 'g-14', guestName: 'Camila Nunes', guess: 438, createdAt: Date.now() - 2300000 },
    { id: 'g-15', guestName: 'Thiago Ferreira', guess: 462, createdAt: Date.now() - 2200000 },
    { id: 'g-16', guestName: 'Larissa Gomes', guess: 477, createdAt: Date.now() - 2100000 },
    { id: 'g-17', guestName: 'Bruno Ribeiro', guess: 486, createdAt: Date.now() - 2000000 },
    { id: 'g-18', guestName: 'Amanda Silva', guess: 493, createdAt: Date.now() - 1900000 },
  ],
  pastaGame: {
    actualCount: 500,
    revealedIds: [],
    activeGuessId: null,
    finalRevealed: false,
  },
  tvActiveGame: 'lock',
});

function loadLocalState() {
  try {
    ['cha_de_panela_proto_v1', 'cha_de_panela_proto_v2', 'cha_de_panela_proto_v3', 'cha_de_panela_proto_v4'].forEach(
      (oldKey) => localStorage.removeItem(oldKey)
    );
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialState();
  }
}

let channel = null;
if (typeof BroadcastChannel !== 'undefined') {
  channel = new BroadcastChannel(CHANNEL_NAME);
}

function saveAndBroadcastLocal(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  if (channel) channel.postMessage(nextState);
}

function mapRowToState(cfg, orders, guesses) {
  return {
    config: {
      eventName: cfg.event_name,
      pixKey: cfg.pix_key,
      pixReceiver: cfg.pix_receiver,
      keyPrice: cfg.key_price,
      minKeysGoal: cfg.min_keys_goal,
    },
    keyOrders: (orders || []).map((o) => ({
      id: o.id,
      guestName: o.guest_name,
      qty: o.qty,
      status: o.status,
      keys: o.keys || [],
      createdAt: new Date(o.created_at).getTime(),
    })),
    nextKeyNumber: cfg.next_key_number,
    submissionsClosed: cfg.submissions_closed,
    lockGame: {
      winningKey: cfg.winning_key,
      testedKeys: cfg.tested_keys || [],
      currentTestingKey: cfg.current_testing_key,
      lastResult: cfg.last_result,
      winnerRevealed: cfg.winner_revealed,
    },
    pastaGuesses: (guesses || []).map((g) => ({
      id: g.id,
      guestName: g.guest_name,
      guess: g.guess,
      createdAt: new Date(g.created_at).getTime(),
    })),
    pastaGame: {
      actualCount: cfg.pasta_actual_count,
      revealedIds: cfg.pasta_revealed_ids || [],
      activeGuessId: cfg.pasta_active_guess_id,
      finalRevealed: cfg.pasta_final_revealed,
    },
    tvActiveGame: cfg.tv_active_game || 'lock',
  };
}

export function useGameStore() {
  const [state, setState] = useState(() => loadLocalState());
  const [connectionStatus, setConnectionStatus] = useState(() =>
    isSupabaseConfigured ? 'connecting' : 'local'
  );

  const fetchFromSupabase = useCallback(async () => {
    if (!supabase) return false;
    try {
      const [cfgRes, ordRes, guessRes] = await Promise.all([
        supabase.from('event_config').select('*').eq('id', 'main').single(),
        supabase.from('key_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('pasta_guesses').select('*').order('created_at', { ascending: false }),
      ]);

      if (cfgRes.error || ordRes.error || guessRes.error) {
        setConnectionStatus('needs_schema');
        return false;
      }

      setState(mapRowToState(cfgRes.data, ordRes.data, guessRes.data));
      setConnectionStatus('supabase');
      return true;
    } catch {
      setConnectionStatus('needs_schema');
      return false;
    }
  }, []);

  useEffect(() => {
    let activeChannel = null;

    if (isSupabaseConfigured && supabase) {
      (async () => {
        const ok = await fetchFromSupabase();
        if (!ok) return;
        activeChannel = supabase
          .channel('cha-de-panela-realtime')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'event_config' }, () => {
            fetchFromSupabase();
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'key_orders' }, () => {
            fetchFromSupabase();
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'pasta_guesses' }, () => {
            fetchFromSupabase();
          })
          .subscribe();
      })();
    }

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue && connectionStatus !== 'supabase') {
        try {
          setState(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };

    const onMessage = (e) => {
      if (e.data && connectionStatus !== 'supabase') {
        setState(e.data);
      }
    };

    window.addEventListener('storage', onStorage);
    if (channel) channel.addEventListener('message', onMessage);

    return () => {
      if (activeChannel && supabase) supabase.removeChannel(activeChannel);
      window.removeEventListener('storage', onStorage);
      if (channel) channel.removeEventListener('message', onMessage);
    };
  }, [fetchFromSupabase, connectionStatus]);

  const updateLocalState = (updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveAndBroadcastLocal(next);
      return next;
    });
  };

  const syncConfigPatchToSupabase = async (nextState) => {
    if (connectionStatus !== 'supabase' || !supabase) return;
    await supabase
      .from('event_config')
      .update({
        event_name: nextState.config.eventName,
        pix_key: nextState.config.pixKey,
        pix_receiver: nextState.config.pixReceiver,
        key_price: nextState.config.keyPrice,
        min_keys_goal: nextState.config.minKeysGoal,
        submissions_closed: nextState.submissionsClosed,
        winning_key: nextState.lockGame.winningKey,
        tested_keys: nextState.lockGame.testedKeys,
        current_testing_key: nextState.lockGame.currentTestingKey,
        last_result: nextState.lockGame.lastResult,
        winner_revealed: nextState.lockGame.winnerRevealed,
        pasta_actual_count: nextState.pastaGame.actualCount,
        pasta_revealed_ids: nextState.pastaGame.revealedIds,
        pasta_active_guess_id: nextState.pastaGame.activeGuessId,
        pasta_final_revealed: nextState.pastaGame.finalRevealed,
        tv_active_game: nextState.tvActiveGame,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 'main');
  };

  const updateState = (updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (connectionStatus === 'supabase') {
        syncConfigPatchToSupabase(next);
      } else {
        saveAndBroadcastLocal(next);
      }
      return next;
    });
  };

  // Ações de Convidado
  const requestKeys = async (guestName, qty) => {
    const cleanName = guestName.trim();
    const count = Math.max(1, Math.min(100, Number(qty) || 1));
    if (!cleanName) return null;

    if (connectionStatus === 'supabase' && supabase) {
      const { data, error } = await supabase
        .from('key_orders')
        .insert({ guest_name: cleanName, qty: count, status: 'pending', keys: [] })
        .select()
        .single();
      if (!error && data) {
        const mapped = {
          id: data.id,
          guestName: data.guest_name,
          qty: data.qty,
          status: data.status,
          keys: data.keys || [],
          createdAt: new Date(data.created_at).getTime(),
        };
        setState((prev) => ({ ...prev, keyOrders: [mapped, ...prev.keyOrders] }));
        return mapped;
      }
    }

    const order = {
      id: `ord-${Date.now()}`,
      guestName: cleanName,
      qty: count,
      status: 'pending',
      keys: [],
      createdAt: Date.now(),
    };
    updateLocalState((prev) => ({ ...prev, keyOrders: [order, ...prev.keyOrders] }));
    return order;
  };

  const submitPastaGuess = async (guestName, guess) => {
    const cleanName = guestName.trim();
    const numericGuess = Math.max(1, Math.round(Number(guess) || 0));
    if (!cleanName || !numericGuess) return null;

    if (connectionStatus === 'supabase' && supabase) {
      const { data, error } = await supabase
        .from('pasta_guesses')
        .insert({ guest_name: cleanName, guess: numericGuess })
        .select()
        .single();
      if (!error && data) {
        const mapped = {
          id: data.id,
          guestName: data.guest_name,
          guess: data.guess,
          createdAt: new Date(data.created_at).getTime(),
        };
        setState((prev) => ({ ...prev, pastaGuesses: [mapped, ...prev.pastaGuesses] }));
        return mapped;
      }
    }

    const entry = {
      id: `g-${Date.now()}`,
      guestName: cleanName,
      guess: numericGuess,
      createdAt: Date.now(),
    };
    updateLocalState((prev) => ({ ...prev, pastaGuesses: [entry, ...prev.pastaGuesses] }));
    return entry;
  };

  // Ações do Admin
  const approveOrder = async (orderId) => {
    if (connectionStatus === 'supabase' && supabase) {
      await supabase.rpc('approve_key_order', { p_order_id: orderId });
      await fetchFromSupabase();
      return;
    }

    updateLocalState((prev) => {
      let nextNum = prev.nextKeyNumber;
      const updatedOrders = prev.keyOrders.map((o) => {
        if (o.id !== orderId || o.status === 'approved') return o;
        const keys = Array.from({ length: o.qty }, () => nextNum++);
        return { ...o, status: 'approved', keys };
      });
      return { ...prev, keyOrders: updatedOrders, nextKeyNumber: nextNum };
    });
  };

  const rejectOrder = async (orderId) => {
    if (connectionStatus === 'supabase' && supabase) {
      await supabase.from('key_orders').delete().eq('id', orderId);
      setState((prev) => ({
        ...prev,
        keyOrders: prev.keyOrders.filter((o) => o.id !== orderId),
      }));
      return;
    }

    updateLocalState((prev) => ({
      ...prev,
      keyOrders: prev.keyOrders.filter((o) => o.id !== orderId),
    }));
  };

  const setWinningKey = (keyNumber) => {
    updateState((prev) => ({
      ...prev,
      lockGame: { ...prev.lockGame, winningKey: Number(keyNumber) || null },
    }));
  };

  const closeSubmissionsAndDrawKey = async () => {
    if (connectionStatus === 'supabase' && supabase) {
      await supabase.rpc('close_submissions_and_draw_key');
      await fetchFromSupabase();
      return;
    }

    updateLocalState((prev) => {
      const allKeys = prev.keyOrders.filter((o) => o.status === 'approved').flatMap((o) => o.keys);
      const picked = allKeys.length > 0 ? allKeys[Math.floor(Math.random() * allKeys.length)] : null;
      return {
        ...prev,
        submissionsClosed: true,
        lockGame: {
          ...prev.lockGame,
          winningKey: picked,
          testedKeys: [],
          currentTestingKey: null,
          lastResult: null,
          winnerRevealed: false,
        },
      };
    });
  };

  const reopenSubmissions = () => {
    updateState((prev) => ({
      ...prev,
      submissionsClosed: false,
      lockGame: {
        ...prev.lockGame,
        winningKey: null,
        testedKeys: [],
        currentTestingKey: null,
        lastResult: null,
        winnerRevealed: false,
      },
    }));
  };

  const drawRandomWinningKey = () => {
    updateState((prev) => {
      const allKeys = prev.keyOrders.filter((o) => o.status === 'approved').flatMap((o) => o.keys);
      if (allKeys.length === 0) return prev;
      const picked = allKeys[Math.floor(Math.random() * allKeys.length)];
      return {
        ...prev,
        lockGame: {
          ...prev.lockGame,
          winningKey: picked,
          testedKeys: [],
          currentTestingKey: null,
          lastResult: null,
          winnerRevealed: false,
        },
      };
    });
  };

  const resetLockReveal = () => {
    updateState((prev) => ({
      ...prev,
      lockGame: {
        ...prev.lockGame,
        testedKeys: [],
        currentTestingKey: null,
        lastResult: null,
        winnerRevealed: false,
      },
    }));
  };

  const updateConfig = (partial) => {
    updateState((prev) => ({
      ...prev,
      config: { ...prev.config, ...partial },
    }));
  };

  const setPastaActualCount = (count) => {
    updateState((prev) => ({
      ...prev,
      pastaGame: { ...prev.pastaGame, actualCount: Math.max(1, Number(count) || 1) },
    }));
  };

  const deletePastaGuess = async (id) => {
    if (connectionStatus === 'supabase' && supabase) {
      await supabase.from('pasta_guesses').delete().eq('id', id);
      await fetchFromSupabase();
      return;
    }

    updateLocalState((prev) => ({
      ...prev,
      pastaGuesses: prev.pastaGuesses.filter((g) => g.id !== id),
      pastaGame: {
        ...prev.pastaGame,
        revealedIds: prev.pastaGame.revealedIds.filter((rid) => rid !== id),
        activeGuessId: prev.pastaGame.activeGuessId === id ? null : prev.pastaGame.activeGuessId,
      },
    }));
  };

  const resetPastaReveal = () => {
    updateState((prev) => ({
      ...prev,
      pastaGame: {
        ...prev.pastaGame,
        revealedIds: [],
        activeGuessId: null,
        finalRevealed: false,
      },
    }));
  };

  const resetAllDemo = async () => {
    const fresh = createInitialState();
    if (connectionStatus === 'supabase' && supabase) {
      await supabase.from('key_orders').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('pasta_guesses').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('key_orders').insert(
        fresh.keyOrders.map((o) => ({
          guest_name: o.guestName,
          qty: o.qty,
          status: o.status,
          keys: o.keys,
        }))
      );
      await supabase.from('pasta_guesses').insert(
        fresh.pastaGuesses.map((g) => ({
          guest_name: g.guestName,
          guess: g.guess,
        }))
      );
      await supabase
        .from('event_config')
        .update({
          next_key_number: fresh.nextKeyNumber,
          submissions_closed: false,
          winning_key: null,
          tested_keys: [],
          current_testing_key: null,
          last_result: null,
          winner_revealed: false,
          pasta_actual_count: fresh.pastaGame.actualCount,
          pasta_revealed_ids: [],
          pasta_active_guess_id: null,
          pasta_final_revealed: false,
        })
        .eq('id', 'main');
      await fetchFromSupabase();
      return;
    }

    saveAndBroadcastLocal(fresh);
    setState(fresh);
  };

  return {
    state,
    connectionStatus,
    retrySupabase: fetchFromSupabase,
    updateState,
    requestKeys,
    submitPastaGuess,
    approveOrder,
    rejectOrder,
    setWinningKey,
    closeSubmissionsAndDrawKey,
    reopenSubmissions,
    drawRandomWinningKey,
    resetLockReveal,
    updateConfig,
    setPastaActualCount,
    deletePastaGuess,
    resetPastaReveal,
    resetAllDemo,
  };
}

export function getApprovedKeyList(state) {
  const list = [];
  for (const order of state.keyOrders) {
    if (order.status !== 'approved') continue;
    for (const keyNum of order.keys) {
      list.push({ keyNumber: keyNum, guestName: order.guestName });
    }
  }
  return list.sort((a, b) => a.keyNumber - b.keyNumber);
}
