import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import axios from 'axios';

// CONFIGURACIÓN - REEMPLAZA CON TU URL DE GOOGLE SCRIPT
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz0ebC4zQ7qq1As0-WULr53YG2bH7BpEuBQPU84YAHqQf7kcGu60MuOfH51RFZyVDZWeA/exec';
const ACCESS_PIN = '1234';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [viewMode, setViewMode] = useState('current'); // current, income, accounts
  
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Alimentación');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState(null);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState('bank');
  const [newAccountBalance, setNewAccountBalance] = useState('');

  const expenseCategories = ['Alimentación', 'Transporte', 'Vivienda', 'Entretenimiento', 'Salud', 'Educación', 'Ropa', 'Otros'];
  const incomeCategories = ['Salario', 'Freelance', 'Inversiones', 'Regalo', 'Venta', 'Reembolso', 'Otros'];

  const loadData = async () => {
    try {
      setLoading(true);
      const [expensesRes, incomesRes, accountsRes] = await Promise.all([
        axios.get(`${GOOGLE_SCRIPT_URL}?sheet=Gastos`),
        axios.get(`${GOOGLE_SCRIPT_URL}?sheet=Ingresos`),
        axios.get(`${GOOGLE_SCRIPT_URL}?sheet=Cuentas`)
      ]);
      
      const loadedExpenses = (expensesRes.data || []).filter(e => e.id);
      const loadedIncomes = (incomesRes.data || []).filter(i => i.id);
      const loadedAccounts = (accountsRes.data || []).filter(a => a.id);
      
      setExpenses(loadedExpenses);
      setIncomes(loadedIncomes);
      setAccounts(loadedAccounts);
      
      if (loadedAccounts.length > 0) {
        setSelectedAccount(loadedAccounts[0].id);
      } else {
        setShowAccountForm(true);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudieron cargar los datos. Verifica la URL de Google Script.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    if (pinInput === ACCESS_PIN) {
      setIsAuthenticated(true);
      loadData();
    } else {
      Alert.alert('Error', 'PIN incorrecto');
      setPinInput('');
    }
  };

  const saveExpenses = async (newExpenses) => {
    try {
      await axios.post(`${GOOGLE_SCRIPT_URL}?action=update&sheet=Gastos`, newExpenses);
    } catch (error) {
      Alert.alert('Error', 'Error al guardar');
    }
  };

  const saveIncomes = async (newIncomes) => {
    try {
      await axios.post(`${GOOGLE_SCRIPT_URL}?action=update&sheet=Ingresos`, newIncomes);
    } catch (error) {
      Alert.alert('Error', 'Error al guardar');
    }
  };

  const saveAccounts = async (newAccounts) => {
    try {
      await axios.post(`${GOOGLE_SCRIPT_URL}?action=update&sheet=Cuentas`, newAccounts);
    } catch (error) {
      Alert.alert('Error', 'Error al guardar');
    }
  };

  const handleEditAccount = (account) => {
    setEditingAccountId(account.id);
    setNewAccountName(account.name);
    setNewAccountType(account.type);
    setNewAccountBalance(account.initialBalance.toString());
    setShowAccountForm(true);
  };

  const addOrUpdateAccount = async () => {
    if (!newAccountName || !newAccountBalance) {
      Alert.alert('Error', 'Completa todos los campos');
      return;
    }

    let updatedAccounts;
    if (editingAccountId) {
      updatedAccounts = accounts.map(acc => 
        acc.id === editingAccountId 
          ? { ...acc, name: newAccountName, type: newAccountType, initialBalance: parseFloat(newAccountBalance) }
          : acc
      );
    } else {
      const newAcc = { 
        id: Date.now().toString(), 
        name: newAccountName, 
        type: newAccountType, 
        initialBalance: parseFloat(newAccountBalance), 
        createdAt: new Date().toISOString() 
      };
      updatedAccounts = [...accounts, newAcc];
      if (accounts.length === 0) setSelectedAccount(newAcc.id);
    }

    setAccounts(updatedAccounts);
    await saveAccounts(updatedAccounts);
    resetAccountForm();
    Alert.alert('✅', 'Cuenta guardada');
  };

  const deleteAccount = (id) => {
    Alert.alert('Eliminar', '¿Eliminar esta cuenta?', [
      { text: 'Cancelar' },
      { 
        text: 'Eliminar', 
        style: 'destructive',
        onPress: async () => {
          const updated = accounts.filter(a => a.id !== id);
          setAccounts(updated);
          await saveAccounts(updated);
        }
      }
    ]);
  };

  const resetAccountForm = () => {
    setNewAccountName('');
    setNewAccountBalance('');
    setNewAccountType('bank');
    setEditingAccountId(null);
    setShowAccountForm(false);
  };

  const addExpense = async () => {
    if (!description || !amount || !selectedAccount) {
      Alert.alert('Error', 'Completa todos los campos');
      return;
    }
    
    const newExp = { 
      id: Date.now().toString(), 
      description, 
      amount: parseFloat(amount), 
      category, 
      accountId: selectedAccount, 
      date 
    };
    
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    await saveExpenses(updated);
    
    setDescription('');
    setAmount('');
    Alert.alert('✅', 'Gasto agregado');
  };

  const addIncome = async () => {
    if (!description || !amount || !selectedAccount) {
      Alert.alert('Error', 'Completa todos los campos');
      return;
    }
    
    const newInc = { 
      id: Date.now().toString(), 
      description, 
      amount: parseFloat(amount), 
      category, 
      accountId: selectedAccount, 
      date 
    };
    
    const updated = [newInc, ...incomes];
    setIncomes(updated);
    await saveIncomes(updated);
    
    setDescription('');
    setAmount('');
    Alert.alert('✅', 'Ingreso agregado');
  };

  const deleteExpense = (id) => {
    Alert.alert('Eliminar', '¿Eliminar este gasto?', [
      { text: 'No' },
      { 
        text: 'Sí', 
        onPress: async () => {
          const updated = expenses.filter(e => e.id !== id);
          setExpenses(updated);
          await saveExpenses(updated);
        }
      }
    ]);
  };

  const deleteIncome = (id) => {
    Alert.alert('Eliminar', '¿Eliminar este ingreso?', [
      { text: 'No' },
      { 
        text: 'Sí', 
        onPress: async () => {
          const updated = incomes.filter(i => i.id !== id);
          setIncomes(updated);
          await saveIncomes(updated);
        }
      }
    ]);
  };

  const getAccountBalance = (accountId) => {
    const account = accounts.find(a => a.id === accountId);
    if (!account) return 0;
    const spent = expenses.filter(e => e.accountId === accountId).reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const earned = incomes.filter(i => i.accountId === accountId).reduce((sum, i) => sum + parseFloat(i.amount || 0), 0);
    return parseFloat(account.initialBalance) + earned - spent;
  };

  const getTotalBalance = () => accounts.reduce((sum, acc) => sum + getAccountBalance(acc.id), 0);

  const getCurrentMonthExpenses = () => {
    const now = new Date();
    return expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  };

  const getCurrentMonthIncomes = () => {
    const now = new Date();
    return incomes.filter(i => {
      const d = new Date(i.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  };

  const totalMonthExpenses = getCurrentMonthExpenses().reduce((s, e) => s + parseFloat(e.amount), 0);
  const totalMonthIncomes = getCurrentMonthIncomes().reduce((s, i) => s + parseFloat(i.amount), 0);
  const monthlyBalance = totalMonthIncomes - totalMonthExpenses;

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.loginContainer}>
        <StatusBar barStyle="dark-content" />
        <Text style={{fontSize: 60, marginBottom: 20}}>🔒</Text>
        <Text style={styles.loginTitle}>Mis Finanzas</Text>
        <TextInput 
          style={styles.loginInput} 
          placeholder="Ingresa tu PIN" 
          secureTextEntry 
          keyboardType="number-pad" 
          value={pinInput} 
          onChangeText={setPinInput}
          maxLength={4}
        />
        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
          <Text style={styles.buttonText}>ENTRAR</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Cargando...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView>
        <View style={styles.header}>
          <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
            <Text style={styles.title}>💰 Mis Finanzas</Text>
            <TouchableOpacity onPress={() => setIsAuthenticated(false)}>
              <Text style={{color: 'white', fontSize: 24}}>🔒</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Resumen Principal */}
        <View style={styles.mainSummary}>
          <Text style={styles.mainSummaryLabel}>Balance Total</Text>
          <Text style={styles.mainSummaryValue}>€{getTotalBalance().toFixed(2)}</Text>
          <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 10}}>
            <View>
              <Text style={styles.miniLabel}>Ingresos Mes</Text>
              <Text style={styles.miniValue}>+€{totalMonthIncomes.toFixed(2)}</Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>Gastos Mes</Text>
              <Text style={styles.miniValue}>-€{totalMonthExpenses.toFixed(2)}</Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>Balance</Text>
              <Text style={[styles.miniValue, {color: monthlyBalance >= 0 ? '#10b981' : '#ef4444'}]}>
                €{monthlyBalance.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.tabs}>
          <TouchableOpacity 
            style={[styles.tab, viewMode === 'current' && styles.tabActive]} 
            onPress={() => {setViewMode('current'); setCategory(expenseCategories[0]);}}
          >
            <Text style={[styles.tabText, viewMode === 'current' && styles.tabTextActive]}>Gastos</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, viewMode === 'income' && styles.tabActive]} 
            onPress={() => {setViewMode('income'); setCategory(incomeCategories[0]);}}
          >
            <Text style={[styles.tabText, viewMode === 'income' && styles.tabTextActive]}>Ingresos</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, viewMode === 'accounts' && styles.tabActive]} 
            onPress={() => setViewMode('accounts')}
          >
            <Text style={[styles.tabText, viewMode === 'accounts' && styles.tabTextActive]}>Cuentas</Text>
          </TouchableOpacity>
        </View>

        {viewMode === 'accounts' ? (
          <>
            <View style={styles.summaryCards}>
              <View style={[styles.card, styles.cardGreen]}>
                <Text style={styles.cardLabel}>Total Disponible</Text>
                <Text style={styles.cardValue}>€{getTotalBalance().toFixed(2)}</Text>
                <Text style={styles.cardSubtext}>{accounts.length} cuenta(s)</Text>
              </View>
            </View>

            {showAccountForm ? (
              <View style={styles.form}>
                <Text style={styles.formTitle}>{editingAccountId ? 'Editar' : 'Nueva'} Cuenta</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="Nombre (ej: BBVA, Efectivo)" 
                  value={newAccountName} 
                  onChangeText={setNewAccountName} 
                />
                <View style={styles.pickerContainer}>
                  <TouchableOpacity 
                    style={[styles.pickerButton, newAccountType === 'bank' && styles.pickerButtonActive]} 
                    onPress={() => setNewAccountType('bank')}
                  >
                    <Text style={styles.pickerButtonText}>🏦 Banco</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.pickerButton, newAccountType === 'cash' && styles.pickerButtonActive]} 
                    onPress={() => setNewAccountType('cash')}
                  >
                    <Text style={styles.pickerButtonText}>💵 Efectivo</Text>
                  </TouchableOpacity>
                </View>
                <TextInput 
                  style={styles.input} 
                  placeholder="Saldo Inicial (€)" 
                  value={newAccountBalance} 
                  onChangeText={setNewAccountBalance} 
                  keyboardType="decimal-pad" 
                />
                <TouchableOpacity style={styles.button} onPress={addOrUpdateAccount}>
                  <Text style={styles.buttonText}>Guardar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.buttonSecondary]} onPress={resetAccountForm}>
                  <Text style={styles.buttonTextSecondary}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.addButton} onPress={() => setShowAccountForm(true)}>
                <Text style={styles.addButtonText}>+ Añadir Cuenta</Text>
              </TouchableOpacity>
            )}

            {accounts.map(acc => (
              <View key={acc.id} style={styles.accountCard}>
                <View style={styles.accountHeader}>
                  <View>
                    <Text style={styles.accountName}>{acc.type === 'cash' ? '💵' : '🏦'} {acc.name}</Text>
                    <Text style={styles.accountType}>{acc.type === 'cash' ? 'Efectivo' : 'Banco'}</Text>
                  </View>
                  <View style={{flexDirection: 'row', gap: 15}}>
                    <TouchableOpacity onPress={() => handleEditAccount(acc)}>
                      <Text style={{fontSize: 22}}>✏️</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteAccount(acc.id)}>
                      <Text style={{fontSize: 22}}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={styles.accountBalance}>€{getAccountBalance(acc.id).toFixed(2)}</Text>
                <Text style={styles.accountDetails}>Inicial: €{parseFloat(acc.initialBalance).toFixed(2)}</Text>
              </View>
            ))}
          </>
        ) : viewMode === 'income' ? (
          <>
            <View style={styles.summaryCards}>
              <View style={[styles.card, styles.cardGreen]}>
                <Text style={styles.cardLabel}>Ingresos del Mes</Text>
                <Text style={styles.cardValue}>+€{totalMonthIncomes.toFixed(2)}</Text>
                <Text style={styles.cardSubtext}>{getCurrentMonthIncomes().length} ingreso(s)</Text>
              </View>
            </View>

            {accounts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No tienes cuentas</Text>
                <TouchableOpacity style={styles.button} onPress={() => setViewMode('accounts')}>
                  <Text style={styles.buttonText}>Crear Primera Cuenta</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.form}>
                  <Text style={styles.formTitle}>Nuevo Ingreso</Text>
                  
                  <Text style={styles.label}>Cuenta</Text>
                  <ScrollView horizontal style={{marginBottom: 10}} showsHorizontalScrollIndicator={false}>
                    {accounts.map(acc => (
                      <TouchableOpacity 
                        key={acc.id} 
                        style={[styles.accountOption, selectedAccount === acc.id && styles.accountOptionActive]} 
                        onPress={() => setSelectedAccount(acc.id)}
                      >
                        <Text style={{color: selectedAccount === acc.id ? 'white' : '#333', fontSize: 13}}>
                          {acc.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <TextInput 
                    style={styles.input} 
                    placeholder="Descripción (ej: Salario Enero)" 
                    value={description} 
                    onChangeText={setDescription} 
                  />
                  <TextInput 
                    style={styles.input} 
                    placeholder="Cantidad (€)" 
                    value={amount} 
                    onChangeText={setAmount} 
                    keyboardType="decimal-pad" 
                  />
                  
                  <Text style={styles.label}>Categoría</Text>
                  <ScrollView horizontal style={{marginBottom: 10}} showsHorizontalScrollIndicator={false}>
                    {incomeCategories.map(cat => (
                      <TouchableOpacity 
                        key={cat} 
                        style={[styles.categoryChip, category === cat && styles.categoryChipActive]} 
                        onPress={() => setCategory(cat)}
                      >
                        <Text style={{fontSize: 12}}>{cat}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <TouchableOpacity style={[styles.button, styles.buttonGreen]} onPress={addIncome}>
                    <Text style={styles.buttonText}>+ Agregar Ingreso</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Ingresos del Mes</Text>
                  {getCurrentMonthIncomes().length === 0 ? (
                    <Text style={styles.emptyText}>No hay ingresos este mes</Text>
                  ) : (
                    getCurrentMonthIncomes().map(inc => {
                      const account = accounts.find(a => a.id === inc.accountId);
                      return (
                        <View key={inc.id} style={styles.incomeCard}>
                          <View style={{flex: 1}}>
                            <Text style={styles.incomeCategory}>{inc.category}</Text>
                            <Text style={styles.incomeDescription}>{inc.description}</Text>
                            <Text style={styles.incomeDate}>{account?.name} • {inc.date}</Text>
                          </View>
                          <View style={{alignItems: 'flex-end'}}>
                            <Text style={styles.incomeAmount}>+€{parseFloat(inc.amount).toFixed(2)}</Text>
                            <TouchableOpacity onPress={() => deleteIncome(inc.id)}>
                              <Text style={{fontSize: 20}}>🗑️</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              </>
            )}
          </>
        ) : (
          <>
            <View style={styles.summaryCards}>
              <View style={[styles.card, styles.cardPurple]}>
                <Text style={styles.cardLabel}>Gastos del Mes</Text>
                <Text style={styles.cardValue}>-€{totalMonthExpenses.toFixed(2)}</Text>
                <Text style={styles.cardSubtext}>{getCurrentMonthExpenses().length} gasto(s)</Text>
              </View>
            </View>

            {accounts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No tienes cuentas</Text>
                <TouchableOpacity style={styles.button} onPress={() => setViewMode('accounts')}>
                  <Text style={styles.buttonText}>Crear Primera Cuenta</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.form}>
                  <Text style={styles.formTitle}>Nuevo Gasto</Text>
                  
                  <Text style={styles.label}>Cuenta</Text>
                  <ScrollView horizontal style={{marginBottom: 10}} showsHorizontalScrollIndicator={false}>
                    {accounts.map(acc => (
                      <TouchableOpacity 
                        key={acc.id} 
                        style={[styles.accountOption, selectedAccount === acc.id && styles.accountOptionActive]} 
                        onPress={() => setSelectedAccount(acc.id)}
                      >
                        <Text style={{color: selectedAccount === acc.id ? 'white' : '#333', fontSize: 13}}>
                          {acc.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <TextInput 
                    style={styles.input} 
                    placeholder="Descripción" 
                    value={description} 
                    onChangeText={setDescription} 
                  />
                  <TextInput 
                    style={styles.input} 
                    placeholder="Cantidad (€)" 
                    value={amount} 
                    onChangeText={setAmount} 
                    keyboardType="decimal-pad" 
                  />
                  
                  <Text style={styles.label}>Categoría</Text>
                  <ScrollView horizontal style={{marginBottom: 10}} showsHorizontalScrollIndicator={false}>
                    {expenseCategories.map(cat => (
                      <TouchableOpacity 
                        key={cat} 
                        style={[styles.categoryChip, category === cat && styles.categoryChipActive]} 
                        onPress={() => setCategory(cat)}
                      >
                        <Text style={{fontSize: 12}}>{cat}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <TouchableOpacity style={styles.button} onPress={addExpense}>
                    <Text style={styles.buttonText}>+ Agregar Gasto</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Gastos del Mes</Text>
                  {getCurrentMonthExpenses().length === 0 ? (
                    <Text style={styles.emptyText}>No hay gastos este mes</Text>
                  ) : (
                    getCurrentMonthExpenses().map(exp => {
                      const account = accounts.find(a => a.id === exp.accountId);
                      return (
                        <View key={exp.id} style={styles.expenseCard}>
                          <View style={{flex: 1}}>
                            <Text style={styles.expenseCategory}>{exp.category}</Text>
                            <Text style={styles.expenseDescription}>{exp.description}</Text>
                            <Text style={styles.expenseDate}>{account?.name} • {exp.date}</Text>
                          </View>
                          <View style={{alignItems: 'flex-end'}}>
                            <Text style={styles.expenseAmount}>-€{parseFloat(exp.amount).toFixed(2)}</Text>
                            <TouchableOpacity onPress={() => deleteExpense(exp.id)}>
                              <Text style={{fontSize: 20}}>🗑️</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  header: { padding: 20, backgroundColor: '#6366f1' },
  title: { fontSize: 26, fontWeight: 'bold', color: 'white' },
  mainSummary: { margin: 10, padding: 20, backgroundColor: 'white', borderRadius: 15, borderWidth: 2, borderColor: '#6366f1' },
  mainSummaryLabel: { fontSize: 14, color: '#666', marginBottom: 5 },
  mainSummaryValue: { fontSize: 36, fontWeight: 'bold', color: '#6366f1' },
  miniLabel: { fontSize: 11, color: '#666', marginBottom: 3 },
  miniValue: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4ff' },
  loadingText: { marginTop: 10, color: '#666', fontSize: 16 },
  loginContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4ff', padding: 30 },
  loginTitle: { fontSize: 28, fontWeight: 'bold', marginBottom: 30, color: '#6366f1' },
  loginInput: { backgroundColor: 'white', width: '100%', padding: 18, borderRadius: 12, textAlign: 'center', fontSize: 28, marginBottom: 20, borderWidth: 2, borderColor: '#e5e7eb' },
  loginButton: { backgroundColor: '#6366f1', padding: 18, borderRadius: 12, width: '100%', alignItems: 'center' },
  tabs: { flexDirection: 'row', padding: 10, gap: 10 },
  tab: { flex: 1, padding: 14, backgroundColor: '#e5e7eb', borderRadius: 12, alignItems: 'center' },
  tabActive: { backgroundColor: '#6366f1' },
  tabText: { fontWeight: 'bold', color: '#666', fontSize: 14 },
  tabTextActive: { color: 'white' },
  summaryCards: { flexDirection: 'row', padding: 10, gap: 10 },
  card: { flex: 1, padding: 16, borderRadius: 15 },
  cardGreen: { backgroundColor: '#10b981' },
  cardPurple: { backgroundColor: '#6366f1' },
  cardLabel: { fontSize: 12, color: 'white', opacity: 0.9, marginBottom: 5 },
  cardValue: { fontSize: 26, fontWeight: 'bold', color: 'white' },
  cardSubtext: { fontSize: 11, color: 'white', opacity: 0.8, marginTop: 5 },
  form: { margin: 10, padding: 16, backgroundColor: 'white', borderRadius: 15 },
  formTitle: { fontSize: 19, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  label: { fontSize: 13, fontWeight: '600', color: '#666', marginBottom: 8, marginTop: 5 },
  input: { backgroundColor: '#f3f4f6', padding: 14, borderRadius: 10, marginBottom: 12, fontSize: 16 },
  button: { backgroundColor: '#6366f1', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 5 },
  buttonGreen: { backgroundColor: '#10b981' },
  buttonSecondary: { backgroundColor: '#e5e7eb', marginTop: 8 },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  buttonTextSecondary: { color: '#666', fontWeight: 'bold', fontSize: 16 },
  addButton: { margin: 10, padding: 16, backgroundColor: '#6366f1', borderRadius: 12, alignItems: 'center' },
  addButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  accountCard: { margin: 10, padding: 16, backgroundColor: 'white', borderRadius: 15, borderLeftWidth: 5, borderLeftColor: '#6366f1' },
  accountHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, alignItems: 'center' },
  accountName: { fontSize: 17, fontWeight: 'bold', color: '#333' },
  accountType: { fontSize: 12, color: '#666', marginTop: 2 },
  accountBalance: { fontSize: 30, fontWeight: 'bold', color: '#6366f1', marginBottom: 5 },
  accountDetails: { fontSize: 12, color: '#999' },
  pickerContainer: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  pickerButton: { flex: 1, padding: 12, backgroundColor: '#f3f4f6', borderRadius: 10, alignItems: 'center' },
  pickerButtonActive: { backgroundColor: '#6366f1' },
  pickerButtonText: { fontSize: 14, fontWeight: '600' },
  accountOption: { padding: 10, paddingHorizontal: 16, backgroundColor: '#f3f4f6', borderRadius: 10, marginRight: 8 },
  accountOptionActive: { backgroundColor: '#6366f1' },
  categoryChip: { padding: 8, paddingHorizontal: 14, backgroundColor: '#f3f4f6', borderRadius: 20, marginRight: 8 },
  categoryChipActive: { backgroundColor: '#6366f1' },
  section: { padding: 10, marginBottom: 20 },
  sectionTitle: { fontSize: 19, fontWeight: 'bold', marginBottom: 12, color: '#333' },
  expenseCard: { flexDirection: 'row', backgroundColor: 'white', padding: 14, borderRadius: 12, marginBottom: 10, alignItems: 'center', borderLeftWidth: 4, borderLeftColor: '#ef4444' },
  expenseCategory: { fontSize: 11, color: '#ef4444', fontWeight: '600', marginBottom: 4 },
  expenseDescription: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 3 },
  expenseDate: { fontSize: 11, color: '#666' },
  expenseAmount: { fontSize: 18, fontWeight: 'bold', color: '#ef4444', marginBottom: 8 },
  incomeCard: { flexDirection: 'row', backgroundColor: 'white', padding: 14, borderRadius: 12, marginBottom: 10, alignItems: 'center', borderLeftWidth: 4, borderLeftColor: '#10b981' },
  incomeCategory: { fontSize: 11, color: '#10b981', fontWeight: '600', marginBottom: 4 },
  incomeDescription: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 3 },
  incomeDate: { fontSize: 11, color: '#666' },
  incomeAmount: { fontSize: 18, fontWeight: 'bold', color: '#10b981', marginBottom: 8 },
  emptyState: { padding: 30, alignItems: 'center', backgroundColor: 'white', margin: 10, borderRadius: 15 },
  emptyText: { fontSize: 16, color: '#666', marginBottom: 15 },
});