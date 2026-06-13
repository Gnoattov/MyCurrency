import { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, 
  ActivityIndicator, ScrollView, Image, useWindowDimensions 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const CRYPTO_ICONS = {
  BTC: 'https://assets.coincap.io/assets/icons/btc@2x.png',
  ETH: 'https://assets.coincap.io/assets/icons/eth@2x.png',
  SOL: 'https://assets.coincap.io/assets/icons/sol@2x.png',
  XRP: 'https://assets.coincap.io/assets/icons/xrp@2x.png',
  BNB: 'https://assets.coincap.io/assets/icons/bnb@2x.png',
  LTC: 'https://assets.coincap.io/assets/icons/ltc@2x.png',
};

const FIAT_FLAGS = {
  USD: 'https://flagcdn.com/w40/us.png',
  EUR: 'https://flagcdn.com/w40/eu.png',
  GBP: 'https://flagcdn.com/w40/gb.png',
  JPY: 'https://flagcdn.com/w40/jp.png',
  CAD: 'https://flagcdn.com/w40/ca.png',
  AUD: 'https://flagcdn.com/w40/au.png',
};

const ALTURA_GRAFICO = 180;
const TOPO_GRAFICO = 24;
const BASE_GRAFICO = 8;

function gerarPontosGrafico(high, low, bid, pctChange, largura) {
  const h = parseFloat(high);
  const l = parseFloat(low);
  const b = parseFloat(bid);
  const ehNegativo = parseFloat(pctChange) < 0;
  const alturaUtil = ALTURA_GRAFICO - TOPO_GRAFICO - BASE_GRAFICO;
  const range = h - l || 0.0001;
  const numPontos = 50;
  const semente = Math.round((h + l) * 97) % 99991;
  const larguraDesenho = largura - 6;

  function precoParaY(p) {
    return TOPO_GRAFICO + alturaUtil * (1 - (Math.max(l, Math.min(h, p)) - l) / range);
  }

  let preco = ehNegativo ? h * 0.9995 : l * 1.0005;
  const pontos = [];
  
  for (let i = 0; i < numPontos; i++) {
    const t = i / (numPontos - 1);
    const r = ((semente * 9301 + 49297 * (i + 1)) % 233280) / 233280;
    const ruido = (r - 0.5) * range * 0.35;
    const alvo = (ehNegativo ? h : l) + (b - (ehNegativo ? h : l)) * t;
    preco = preco * 0.65 + (alvo + ruido) * 0.35;
    preco = Math.max(l, Math.min(h, preco));
    pontos.push({ x: t * larguraDesenho + 3, y: precoParaY(preco) });
  }
  
  pontos[numPontos - 1] = { x: larguraDesenho + 3, y: precoParaY(b) };
  return pontos;
}

function construirPathSuave(pontos) {
  let d = `M ${pontos[0].x.toFixed(1)} ${pontos[0].y.toFixed(1)}`;
  for (let i = 1; i < pontos.length; i++) {
    const p0 = pontos[i - 1];
    const p1 = pontos[i];
    const cpx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cpx} ${p0.y.toFixed(1)}, ${cpx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function formatarPrecoPrincipal(bid) {
  const v = parseFloat(bid);
  if (v >= 1000) {
    return `R$ ${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }
  if (v >= 1) {
    return `R$ ${v.toFixed(4)}`;
  }
  return `R$ ${v.toFixed(5)}`;
}

function formatarPrecoDetalhe(val) {
  const v = Math.abs(parseFloat(val));
  if (v >= 1000) {
    return `R$ ${v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }
  if (v >= 1) {
    return `R$ ${v.toFixed(4)}`;
  }
  return `R$ ${v.toFixed(7)}`;
}

function formatarVariacao(varBid) {
  const v = parseFloat(varBid);
  const absoluto = Math.abs(v);
  const sinal = v >= 0 ? '+' : '-';
  const formatado = absoluto >= 1000
    ? absoluto.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    : absoluto >= 1 ? absoluto.toFixed(4)
    : absoluto.toFixed(7);
  return `${sinal}R$ ${formatado}`;
}

function formatarData(dataCriacao) {
  if (!dataCriacao) return '';
  const [data, hora] = dataCriacao.split(' ');
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}, ${hora}`;
}

function LinhaDetalhe({ label, valor, corValor }) {
  return (
    <View style={styles.linhaDetalhe}>
      <Text style={styles.labelDetalhe}>{label}</Text>
      <Text style={[styles.valorDetalhe, corValor ? { color: corValor } : null]}>
        {valor}
      </Text>
    </View>
  );
}

function TelaDetalhes({ navigation, route }) {
  const { moeda } = route.params;
  const { width } = useWindowDimensions();
  const larguraGrafico = width - 64;

  const isPositive = parseFloat(moeda.pctChange) >= 0;
  const corLinha = isPositive ? '#8B5CF6' : '#EF4444';
  const corVariacao = isPositive ? '#10B981' : '#EF4444';

  const pontos = gerarPontosGrafico(moeda.high, moeda.low, moeda.bid, moeda.pctChange, larguraGrafico);
  const pathLinha = construirPathSuave(pontos);
  const primeiro = pontos[0];
  const ultimo = pontos[pontos.length - 1];
  const pathArea = `${pathLinha} L ${ultimo.x} ${ALTURA_GRAFICO} L ${primeiro.x} ${ALTURA_GRAFICO} Z`;
  
  const urlIcone = CRYPTO_ICONS[moeda.code] ?? FIAT_FLAGS[moeda.code];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        
        <View style={styles.headerDetalhe}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.botaoVoltar}>
            <Ionicons name="chevron-back" size={28} color="#8B5CF6" />
          </TouchableOpacity>
          <View style={styles.centerHeader}>
            <View style={styles.cabecalhoMoeda}>
              {urlIcone && (
                <Image source={{ uri: urlIcone }} style={styles.iconeMoedaDetalhe} />
              )}
              <Text style={styles.tituloMoeda}>{moeda.code}/{moeda.codein}</Text>
            </View>
            <Text style={styles.subtituloMoeda}>({moeda.name})</Text>
          </View>
          <View style={{ width: 42 }} />
        </View>

        <View style={styles.cardGrafico}>
          <Text style={styles.precoPrincipal} adjustsFontSizeToFit numberOfLines={1}>
            {moeda.code}1={formatarPrecoPrincipal(moeda.bid)}
          </Text>

          <TouchableOpacity style={styles.botaoPeriodo}>
            <Text style={styles.textoPeriodo}>24h </Text>
            <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={{ marginTop: 12 }}>
            <Svg width={larguraGrafico} height={ALTURA_GRAFICO}>
              <Defs>
                <LinearGradient id="gradiente" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={corLinha} stopOpacity="0.35" />
                  <Stop offset="1" stopColor={corLinha} stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Path d={pathArea} fill="url(#gradiente)" />
              <Path d={pathLinha} fill="none" stroke={corLinha} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              <Circle cx={primeiro.x} cy={primeiro.y} r={5} fill="#8B5CF6" />
              <Circle cx={ultimo.x} cy={ultimo.y} r={5} fill={corLinha} />
              <SvgText x={primeiro.x + 8} y={primeiro.y - 8} fill="#A1A1AA" fontSize={11}>
                {parseFloat(moeda.high).toFixed(5)}
              </SvgText>
              <SvgText x={ultimo.x - 68} y={ultimo.y + 16} fill="#A1A1AA" fontSize={11}>
                {parseFloat(moeda.low).toFixed(5)}
              </SvgText>
            </Svg>
          </View>

          <View style={[styles.barraVariacao, { backgroundColor: isPositive ? '#1A2E1A' : '#2E1A1A' }]}>
            <Text style={styles.labelVariacao}>Variação</Text>
            <Text style={[styles.valorVariacao, { color: corVariacao }]}>
              {isPositive ? '+' : ''}{parseFloat(moeda.pctChange).toFixed(2)}%
              {'  '}{formatarVariacao(moeda.varBid)}
            </Text>
          </View>
        </View>

        <View style={styles.cardDetalhes}>
          <LinhaDetalhe label="Alta (high):" valor={formatarPrecoDetalhe(moeda.high)} />
          <LinhaDetalhe label="Baixa (low):" valor={formatarPrecoDetalhe(moeda.low)} />
          <LinhaDetalhe label="Variacao (varBid):" valor={formatarVariacao(moeda.varBid)} corValor={corVariacao} />
          <LinhaDetalhe label="Variacao % (pctChange):" valor={`${isPositive ? '+' : ''}${parseFloat(moeda.pctChange).toFixed(2)}%`} corValor={corVariacao} />
          <LinhaDetalhe label="Compra (bid):" valor={formatarPrecoDetalhe(moeda.bid)} />
          <LinhaDetalhe label="Venda (ask):" valor={formatarPrecoDetalhe(moeda.ask)} />
          
          <View style={styles.linhaDupla}>
            <View>
              <Text style={styles.labelDetalhe}>Ultima Atualizacao:</Text>
              <Text style={styles.valorDetalhe}>{formatarData(moeda.create_date)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.labelDetalhe}>Timestamp:</Text>
              <Text style={styles.valorDetalhe}>{moeda.timestamp}</Text>
            </View>
          </View>
        </View>

        <View style={styles.linhaBotoes}>
          <TouchableOpacity style={styles.botaoFavorito}>
            <Ionicons name="star-outline" size={18} color="#8B5CF6" />
            <Text style={styles.textoBotaoFavorito}>Adicionar aos Favoritos</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botaoAlerta}>
            <Ionicons name="notifications-outline" size={18} color="#A1A1AA" />
            <Text style={styles.textoBotaoAlerta}>Criar Alerta</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function TelaHome({ route, navigation }) {
  const { user } = route.params ?? {};
  const [cryptoData, setCryptoData] = useState([]);
  const [fiatData, setFiatData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function buscarCotacoes() {
      setLoading(true);
      try {
        const pares = 'BTC-BRL,ETH-BRL,SOL-BRL,XRP-BRL,BNB-BRL,LTC-BRL,USD-BRL,EUR-BRL,GBP-BRL,JPY-BRL,CAD-BRL,AUD-BRL';
        const resposta = await fetch(`https://economia.awesomeapi.com.br/json/last/${pares}`);
        const dados = await resposta.json();
        
        const listaMoedas = Object.values(dados);
        
        const criptos = listaMoedas.filter(item => 
          ['BTC', 'ETH', 'SOL', 'XRP', 'BNB', 'LTC'].includes(item.code)
        );
        
        const fiats = listaMoedas.filter(item => 
          ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'].includes(item.code)
        );
        
        setCryptoData(criptos);
        setFiatData(fiats);
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível carregar as cotações');
      } finally {
        setLoading(false);
      }
    }
    
    buscarCotacoes();
  }, []);

  function formatarPreco(bid) {
    const valor = parseFloat(bid);
    if (valor >= 1000) {
      return `R$ ${Math.round(valor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
    }
    if (valor >= 1) {
      return `R$ ${valor.toFixed(2)}`;
    }
    return `R$ ${valor.toFixed(5)}`;
  }

  // Busca visual apenas - não filtra de verdade (mockada)
  const criptosExibidas = cryptoData;
  const fiatsExibidas = fiatData;

  function CardMoeda({ moeda, tipo }) {
    const isPositive = parseFloat(moeda.pctChange) >= 0;
    const corVariacao = isPositive ? '#10B981' : '#EF4444';
    const urlIcone = tipo === 'crypto' ? CRYPTO_ICONS[moeda.code] : FIAT_FLAGS[moeda.code];
    
    return (
      <TouchableOpacity 
        style={styles.card} 
        activeOpacity={0.8}
        onPress={() => navigation.navigate('Detalhes', { moeda: moeda })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardIconWrapper}>
            {urlIcone && (
              <Image source={{ uri: urlIcone }} style={styles.cardIcon} />
            )}
          </View>
          <Text style={styles.cardCode}>{moeda.code}</Text>
        </View>
        <Text style={styles.cardName}>{moeda.name.split('/')[0]}</Text>
        <Text style={styles.cardPrice}>{formatarPreco(moeda.bid)}</Text>
        <Text style={[styles.cardChange, { color: corVariacao }]}>
          {isPositive ? '+' : ''}{moeda.pctChange}%
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Olá,</Text>
            <Text style={styles.userName}>{user?.firstName || 'Visitante'}</Text>
          </View>
          <TouchableOpacity>
            <Ionicons name="notifications-outline" size={24} color="#A1A1AA" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={18} color="#71717A" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar Moeda (ex: EURBRL)"
            placeholderTextColor="#71717A"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <Text style={styles.sectionPrincipal}>Principais Cotações</Text>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Crypto</Text>
          <Text style={styles.sectionBadge}>24h</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#8B5CF6" style={styles.loader} />
        ) : (
          <View style={styles.grid}>
            {criptosExibidas.map(moeda => (
              <CardMoeda key={moeda.code} moeda={moeda} tipo="crypto" />
            ))}
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Fiat</Text>
          <Text style={styles.sectionBadge}>24h</Text>
        </View>

        <View style={styles.grid}>
          {fiatsExibidas.map(moeda => (
            <CardMoeda key={moeda.code} moeda={moeda} tipo="fiat" />
          ))}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function TelaPerfil({ route, navigation }) {
  const { user } = route.params ?? {};

  function sairDaConta() {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.perfilContainer}>
        <View style={styles.avatar}>
          <Ionicons name="person-circle" size={80} color="#8B5CF6" />
        </View>
        <Text style={styles.perfilNome}>{user?.firstName} {user?.lastName}</Text>
        <Text style={styles.perfilEmail}>{user?.email}</Text>
        <Text style={styles.perfilUsuario}>@{user?.username}</Text>
        
        <TouchableOpacity style={styles.botaoSair} onPress={sairDaConta}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.textoSair}>Sair</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function NavegadorAbas({ route }) {
  const parametros = route.params ?? {};
  
  return (
    <Tab.Navigator
      screenOptions={({ route: rota }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#8B5CF6',
        tabBarInactiveTintColor: '#52525B',
        tabBarIcon: ({ color, size }) => {
          const icones = { HomeTab: 'home', PerfilTab: 'person' };
          return <Ionicons name={icones[rota.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen 
        name="HomeTab" 
        component={TelaHome} 
        initialParams={parametros}
        options={{ title: 'Home' }} 
      />
      <Tab.Screen 
        name="PerfilTab" 
        component={TelaPerfil} 
        initialParams={parametros}
        options={{ title: 'Perfil' }} 
      />
    </Tab.Navigator>
  );
}

function TelaLogin({ navigation }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  async function realizarLogin() {
    if (!email.trim() || !senha.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos');
      return;
    }

    setCarregando(true);

    try {
      const resposta = await fetch('https://dummyjson.com/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: email,
          password: senha,
          expiresInMins: 30,
        }),
      });

      const dados = await resposta.json();

      if (resposta.ok && dados.accessToken) {
        navigation.navigate('Home', {
          user: dados,
          token: dados.accessToken,
        });
      } else {
        Alert.alert('Erro', dados.message || 'Usuário ou senha inválidos');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível conectar ao servidor');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.loginContainer}>
        <Text style={styles.logoNome}>MyCurrency</Text>
        <Text style={styles.logoSlogan}>Acompanhe o mercado</Text>

        <TextInput
          style={styles.input}
          placeholder="Usuário"
          placeholderTextColor="#71717A"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
        />

        <View style={styles.senhaContainer}>
          <TextInput
            style={styles.senhaInput}
            placeholder="Senha"
            placeholderTextColor="#71717A"
            secureTextEntry={!mostrarSenha}
            value={senha}
            onChangeText={setSenha}
          />
          <TouchableOpacity onPress={() => setMostrarSenha(!mostrarSenha)} style={styles.olhoIcon}>
            <Ionicons name={mostrarSenha ? 'eye-outline' : 'eye-off-outline'} size={20} color="#71717A" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.botaoLogin, carregando && styles.botaoDesabilitado]} 
          onPress={realizarLogin}
          disabled={carregando}
        >
          {carregando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBotao}>Entrar</Text>
          )}
        </TouchableOpacity>

        <View style={styles.linksRodape}>
          <TouchableOpacity>
            <Text style={styles.link}>Esqueci a Senha</Text>
          </TouchableOpacity>
          <TouchableOpacity>
            <Text style={styles.link}>Criar Conta</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.dicaTeste}>
          Teste: emilys / emilyspass
        </Text>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={TelaLogin} />
        <Stack.Screen name="Home" component={NavegadorAbas} />
        <Stack.Screen name="Detalhes" component={TelaDetalhes} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#000000' 
  },
  
  loginContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  
  logoNome: { 
    color: '#FFFFFF', 
    fontSize: 40, 
    fontWeight: 'bold',
    marginBottom: 8,
  },
  
  logoSlogan: { 
    color: '#8B5CF6', 
    fontSize: 14, 
    marginBottom: 48,
  },
  
  input: {
    backgroundColor: '#1A1A1A',
    width: '100%',
    padding: 16,
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 16,
  },
  
  senhaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    width: '100%',
    borderRadius: 12,
    marginBottom: 24,
  },
  
  senhaInput: {
    flex: 1,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 16,
  },
  
  olhoIcon: {
    paddingHorizontal: 16,
  },
  
  botaoLogin: {
    backgroundColor: '#8B5CF6',
    width: '100%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  
  botaoDesabilitado: {
    opacity: 0.6,
  },
  
  textoBotao: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  
  linksRodape: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 24,
    paddingHorizontal: 20,
  },
  
  link: {
    color: '#8B5CF6',
    fontSize: 14,
  },
  
  dicaTeste: {
    color: '#52525B',
    fontSize: 12,
    marginTop: 32,
  },
  
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
  },
  
  greeting: {
    color: '#71717A',
    fontSize: 14,
  },
  
  userName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    marginHorizontal: 16,
    marginBottom: 24,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 12,
    gap: 10,
  },
  
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
  },
  
  sectionPrincipal: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 16,
    marginBottom: 16,
  },
  
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  
  sectionBadge: {
    color: '#8B5CF6',
    fontSize: 13,
    fontWeight: '500',
  },
  
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  
  card: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 14,
    width: '48%',
    marginBottom: 16,
  },
  
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  
  cardIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#27272A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  cardIcon: {
    width: 32,
    height: 32,
  },
  
  cardCode: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  
  cardName: {
    color: '#71717A',
    fontSize: 12,
    marginBottom: 8,
  },
  
  cardPrice: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  
  cardChange: {
    fontSize: 13,
    fontWeight: '600',
  },
  
  loader: {
    marginTop: 30,
  },
  
  perfilContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
  },
  
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  
  perfilNome: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  
  perfilEmail: {
    color: '#71717A',
    fontSize: 14,
    marginBottom: 4,
  },
  
  perfilUsuario: {
    color: '#8B5CF6',
    fontSize: 14,
    marginBottom: 40,
  },
  
  botaoSair: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 10,
  },
  
  textoSair: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '500',
  },
  
  tabBar: {
    backgroundColor: '#1A1A1A',
    borderTopWidth: 0,
    height: 55,
    paddingBottom: 8,
    paddingTop: 8,
  },
  
  headerDetalhe: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  
  botaoVoltar: {
    width: 42,
    alignItems: 'center',
  },
  
  centerHeader: {
    flex: 1,
    alignItems: 'center',
  },
  
  cabecalhoMoeda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  
  iconeMoedaDetalhe: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  
  tituloMoeda: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  
  subtituloMoeda: {
    color: '#71717A',
    fontSize: 12,
    marginTop: 4,
  },
  
  cardGrafico: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  
  precoPrincipal: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  
  botaoPeriodo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#27272A',
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 4,
  },
  
  textoPeriodo: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  
  barraVariacao: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 12,
  },
  
  labelVariacao: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  
  valorVariacao: {
    fontSize: 14,
    fontWeight: '600',
  },
  
  cardDetalhes: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  
  linhaDetalhe: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
  },
  
  linhaDupla: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  
  labelDetalhe: {
    color: '#71717A',
    fontSize: 13,
  },
  
  valorDetalhe: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },
  
  linhaBotoes: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 4,
  },
  
  botaoFavorito: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#1E1A2E',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#3B2A5E',
  },
  
  textoBotaoFavorito: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
  
  botaoAlerta: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  
  textoBotaoAlerta: {
    color: '#A1A1AA',
    fontSize: 14,
    fontWeight: '600',
  },
});