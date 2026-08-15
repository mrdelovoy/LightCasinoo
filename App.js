import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ScrollView, Alert, SafeAreaView 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const START_BALANCE = 2000;
const START_CASINO_BANKROLL = 1000000;

const SLOT_SYMBOLS = [
  { symbol: "🍒", prob: 0.32, mult: 4 },
  { symbol: "🍋", prob: 0.25, mult: 6 },
  { symbol: "🔔", prob: 0.18, mult: 10 },
  { symbol: "⭐", prob: 0.12, mult: 18 },
  { symbol: "💎", prob: 0.08, mult: 35 },
  { symbol: "7",  prob: 0.05, mult: 80 },
];

const COLORS = {
  BG: "#101217", PANEL: "#181c24", PANEL_2: "#222733",
  WHITE: "#f5f5f5", GRAY: "#9ca3af",
  GREEN: "#20c997", RED: "#ef5350", GOLD: "#f5c542", BLUE: "#4dabf7",
};

export default function App() {
  const [state, setState] = useState({
    balance: START_BALANCE, casino_bankroll: START_CASINO_BANKROLL,
    total_wagered: 0, total_payouts: 0, rounds: 0, wins: 0, losses: 0,
    largest_win: 0, history: []
  });
  const [screen, setScreen] = useState('menu');
  const [status, setStatus] = useState('Добро пожаловать!');

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('light_casino_save');
        if (saved) setState(JSON.parse(saved));
      } catch (e) {}
    })();
  }, []);

  const settleBet = (game, bet, payout, description) => {
    setState(prev => {
      const net = payout - bet;
      const newState = {
        ...prev,
        balance: prev.balance - bet + payout,
        total_wagered: prev.total_wagered + bet,
        total_payouts: prev.total_payouts + payout,
        rounds: prev.rounds + 1,
        casino_bankroll: prev.casino_bankroll + (bet - payout),
        wins: net > 0 ? prev.wins + 1 : prev.wins,
        losses: net < 0 ? prev.losses + 1 : prev.losses,
        largest_win: net > prev.largest_win ? net : prev.largest_win,
        history: [...prev.history, { time: new Date().toLocaleTimeString(), game, bet, payout, description }].slice(-100)
      };
      AsyncStorage.setItem('light_casino_save', JSON.stringify(newState));
      return newState;
    });
  };

  const Btn = ({ title, onPress, color = COLORS.PANEL_2 }) => (
    <TouchableOpacity onPress={onPress} style={[styles.btn, { backgroundColor: color }]}>
      <Text style={styles.btnText}>{title}</Text>
    </TouchableOpacity>
  );

  const Header = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>LIGHT CASINO</Text>
      <Text style={styles.headerBalance}>{state.balance.toLocaleString('ru-RU')} #</Text>
    </View>
  );

  const renderMenu = () => (
    <View style={styles.center}>
      <Text style={styles.title}>Добро пожаловать</Text>
      <Text style={styles.subtitle}>Виртуальное казино</Text>
      <Btn title="🎰 СЛОТЫ" onPress={() => { setScreen('slots'); setStatus('Готово к игре'); }} color={COLORS.BLUE} />
      <Btn title="🎡 ЕВРОПЕЙСКАЯ РУЛЕТКА" onPress={() => { setScreen('roulette'); setStatus('Сделайте ставку'); }} color={COLORS.BLUE} />
      <Btn title="📊 СТАТИСТИКА" onPress={() => { setScreen('stats'); setStatus('Ваша статистика'); }} color={COLORS.BLUE} />
      <Btn title="📖 ДОКУМЕНТАЦИЯ" onPress={() => { setScreen('docs'); setStatus('Информация'); }} color={COLORS.BLUE} />
    </View>
  );

  const renderSlots = () => {
    const [bet, setBet] = useState('100');
    const [reels, setReels] = useState(['?', '?', '?']);
    const [result, setResult] = useState({ text: 'Готово к игре', color: COLORS.WHITE });
    const [spinning, setSpinning] = useState(false);

    const getSymbol = () => {
      let r = Math.random(); let cur = 0;
      for (let s of SLOT_SYMBOLS) { cur += s.prob; if (r <= cur) return s; }
      return SLOT_SYMBOLS[0];
    };

    const spin = () => {
      if (spinning) return;
      let b = parseInt(bet);
      if (!b || b <= 0) return Alert.alert('Ошибка', 'Введите ставку больше 0');
      if (b > state.balance) return Alert.alert('Ошибка', 'Недостаточно средств');

      setSpinning(true); setStatus('Барабаны вращаются...');
      const final = [getSymbol(), getSymbol(), getSymbol()];
      let step = 0;
      const interval = setInterval(() => {
        setReels([SLOT_SYMBOLS[Math.floor(Math.random()*6)].symbol, SLOT_SYMBOLS[Math.floor(Math.random()*6)].symbol, SLOT_SYMBOLS[Math.floor(Math.random()*6)].symbol]);
        step++;
        if (step >= 15) {
          clearInterval(interval);
          setReels([final[0].symbol, final[1].symbol, final[2].symbol]);
          
          let payout = 0, desc = '';
          if (final[0].symbol === final[1].symbol && final[1].symbol === final[2].symbol) {
            payout = b * final[0].mult; desc = `3 × ${final[0].symbol}, x${final[0].mult}`;
          } else if (final[0].symbol === final[1].symbol || final[1].symbol === final[2].symbol || final[0].symbol === final[2].symbol) {
            payout = Math.floor(b / 2); desc = '2 одинаковых — возврат 50%';
          } else { desc = 'Нет выигрышной комбинации'; }
          
          settleBet('Слоты', b, payout, desc);
          let net = payout - b;
          if (net > 0) { setResult({ text: `WIN +${net}`, color: COLORS.GREEN }); setStatus('Поздравляем!'); }
          else if (payout > 0) { setResult({ text: `Возврат ${payout}`, color: COLORS.GOLD }); setStatus('Частичный возврат.'); }
          else { setResult({ text: 'LOSE', color: COLORS.RED }); setStatus('В этот раз не повезло.'); }
          setSpinning(false);
        }
      }, 80);
    };

    return (
      <View style={styles.center}>
        <Text style={styles.title}>🎰 SLOT MACHINE</Text>
        <View style={styles.row}>
          <Text style={styles.text}>Ставка:</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={bet} onChangeText={setBet} />
        </View>
        <View style={styles.reelFrame}>
          {reels.map((r, i) => <View key={i} style={styles.reel}><Text style={styles.reelText}>{r}</Text></View>)}
        </View>
        <Text style={[styles.text, { color: result.color, fontSize: 20 }]}>{result.text}</Text>
        <Btn title="ВРАЩАТЬ" onPress={spin} color={COLORS.GREEN} />
        <Btn title="← В МЕНЮ" onPress={() => setScreen('menu')} />
      </View>
    );
  };

  const renderRoulette = () => {
    const [bet, setBet] = useState('100');
    const [num, setNum] = useState('0');
    const [result, setResult] = useState({ text: '—', color: COLORS.WHITE });
    const [spinning, setSpinning] = useState(false);

    const spin = () => {
      if (spinning) return;
      let b = parseInt(bet), n = parseInt(num);
      if (!b || b <= 0) return Alert.alert('Ошибка', 'Введите ставку больше 0');
      if (b > state.balance) return Alert.alert('Ошибка', 'Недостаточно средств');
      if (isNaN(n) || n < 0 || n > 36) return Alert.alert('Ошибка', 'Введите число от 0 до 36');

      setSpinning(true); setStatus('Крутим рулетку...');
      const winNum = Math.floor(Math.random() * 37);
      let seq = Array.from({length: 18}, () => Math.floor(Math.random() * 37));
      seq[17] = winNum;
      let step = 0;
      const interval = setInterval(() => {
        setResult({ text: String(seq[step]), color: COLORS.WHITE });
        step++;
        if (step >= 18) {
          clearInterval(interval);
          let payout = 0, desc = '';
          if (winNum === n) { payout = b * 36; desc = `Попадание в ${winNum}`; setResult({ text: `${winNum} WIN`, color: COLORS.GREEN }); }
          else { desc = `Выпало ${winNum}, выбрано ${n}`; setResult({ text: `${winNum} LOSE`, color: COLORS.RED }); }
          settleBet('Рулетка', b, payout, desc);
          setSpinning(false);
        }
      }, 100);
    };

    return (
      <View style={styles.center}>
        <Text style={styles.title}>🎡 РУЛЕТКА</Text>
        <View style={styles.row}>
          <Text style={styles.text}>Число 0-36:</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={num} onChangeText={setNum} />
          <Text style={styles.text}>Ставка:</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={bet} onChangeText={setBet} />
        </View>
        <View style={styles.rouletteResult}><Text style={[styles.text, { color: result.color, fontSize: 40 }]}>{result.text}</Text></View>
        <Btn title="КРУТИТЬ" onPress={spin} color={COLORS.GREEN} />
        <Btn title="← В МЕНЮ" onPress={() => setScreen('menu')} />
      </View>
    );
  };

  const renderStats = () => {
    const ggr = state.total_wagered - state.total_payouts;
    const edge = state.total_wagered > 0 ? (ggr / state.total_wagered * 100).toFixed(2) : '0.00';
    const stats = [
      ["Баланс игрока", `${state.balance.toLocaleString('ru-RU')} #`],
      ["Банкролл казино", `${state.casino_bankroll.toLocaleString('ru-RU')} #`],
      ["Оборот ставок", `${state.total_wagered.toLocaleString('ru-RU')} #`],
      ["Выплаты", `${state.total_payouts.toLocaleString('ru-RU')} #`],
      ["GGR", `${ggr.toLocaleString('ru-RU')} #`],
      ["Фактический edge", `${edge}%`],
      ["Раундов", state.rounds],
      ["Побед игрока", state.wins],
      ["Поражений", state.losses],
      ["Максимальная чистая победа", `${state.largest_win.toLocaleString('ru-RU')} #`],
    ];
    return (
      <ScrollView style={{width: '100%'}}>
        <View style={styles.center}>
          <Text style={styles.title}>📊 ЭКОНОМИКА</Text>
          <View style={styles.panel}>
            {stats.map(([k, v]) => (
              <View key={k} style={styles.statRow}>
                <Text style={styles.statKey}>{k}</Text>
                <Text style={styles.statVal}>{v}</Text>
              </View>
            ))}
          </View>
          <Btn title="📜 История игр" onPress={() => setScreen('history')} color={COLORS.BLUE} />
          <Btn title="← В МЕНЮ" onPress={() => setScreen('menu')} />
        </View>
      </ScrollView>
    );
  };

  const renderHistory = () => (
    <ScrollView style={{width: '100%'}}>
      <View style={styles.center}>
        <Text style={styles.title}>📜 ИСТОРИЯ</Text>
        <View style={styles.panel}>
          {state.history.slice().reverse().map((h, i) => (
            <Text key={i} style={styles.historyItem}>
              [{h.time}] {h.game} | Ставка: {h.bet} | Выплата: {h.payout} | {h.description}
            </Text>
          ))}
          {state.history.length === 0 && <Text style={styles.text}>История пуста</Text>}
        </View>
        <Btn title="← НАЗАД" onPress={() => setScreen('stats')} />
      </View>
    </ScrollView>
  );

  const renderDocs = () => (
    <ScrollView style={{width: '100%'}}>
      <View style={styles.center}>
        <Text style={styles.title}>📖 ДОКУМЕНТАЦИЯ</Text>
        <View style={styles.panel}>
          <Text style={styles.text}>Виртуальное казино. Реальных денег нет.</Text>
          <Text style={styles.text}>Новый игрок получает 2000 #.</Text>
          <Text style={styles.text}>Рулетка: 37 исходов (0-36). Выплата 35:1.</Text>
          <Text style={styles.text}>Слоты: 3 барабана, выплаты зависят от символов.</Text>
          <Text style={styles.text}>Вся статистика сохраняется автоматически.</Text>
        </View>
        <Btn title="← В МЕНЮ" onPress={() => setScreen('menu')} />
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header />
      <ScrollView contentContainerStyle={{flexGrow: 1, width: '100%'}}>
        {screen === 'menu' && renderMenu()}
        {screen === 'slots' && renderSlots()}
        {screen === 'roulette' && renderRoulette()}
        {screen === 'stats' && renderStats()}
        {screen === 'history' && renderHistory()}
        {screen === 'docs' && renderDocs()}
      </ScrollView>
      <View style={styles.footer}><Text style={styles.footerText}>{status}</Text></View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.BG },
  header: { height: 70, backgroundColor: COLORS.PANEL, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
  headerTitle: { color: COLORS.GOLD, fontSize: 22, fontWeight: 'bold' },
  headerBalance: { color: COLORS.WHITE, fontSize: 14, fontWeight: 'bold' },
  center: { flex: 1, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 20 },
  title: { color: COLORS.GOLD, fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  subtitle: { color: COLORS.GRAY, fontSize: 12, marginBottom: 30 },
  text: { color: COLORS.WHITE, fontSize: 14, textAlign: 'center', marginBottom: 10 },
  btn: { width: '90%', padding: 15, borderRadius: 5, alignItems: 'center', marginVertical: 6 },
  btnText: { color: COLORS.WHITE, fontSize: 16, fontWeight: 'bold' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  input: { backgroundColor: COLORS.PANEL, color: COLORS.WHITE, height: 40, width: 80, borderColor: COLORS.PANEL_2, borderWidth: 1, marginHorizontal: 10, textAlign: 'center', borderRadius: 5 },
  reelFrame: { backgroundColor: COLORS.PANEL, padding: 20, borderRadius: 10, flexDirection: 'row', justifyContent: 'center', marginVertical: 20 },
  reel: { backgroundColor: '#fff', width: 60, height: 80, justifyContent: 'center', alignItems: 'center', marginHorizontal: 5, borderRadius: 5 },
  reelText: { fontSize: 40, fontWeight: 'bold' },
  rouletteResult: { backgroundColor: COLORS.PANEL, width: 150, height: 150, justifyContent: 'center', alignItems: 'center', borderRadius: 10, marginVertical: 20 },
  panel: { backgroundColor: COLORS.PANEL, width: '90%', padding: 20, borderRadius: 10 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.PANEL_2 },
  statKey: { color: COLORS.GRAY, fontSize: 14 },
  statVal: { color: COLORS.WHITE, fontSize: 14, fontWeight: 'bold' },
  historyItem: { color: COLORS.GRAY, fontSize: 12, marginBottom: 10 },
  footer: { height: 40, backgroundColor: COLORS.PANEL, justifyContent: 'center', paddingHorizontal: 15 },
  footerText: { color: COLORS.GRAY, fontSize: 12 }
});
