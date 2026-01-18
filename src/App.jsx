import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, Eye, EyeOff, CheckCircle, XCircle, DollarSign, Users } from 'lucide-react';

export default function AgentDealerManagement() {
  const [isAgentLoggedIn, setIsAgentLoggedIn] = useState(false);
  const [agentPassword, setAgentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isLoading, setIsLoading] = useState(true);

  // New State Structure
  const [masterDealers, setMasterDealers] = useState([]); // Global list of dealers
  const [monthlyRecords, setMonthlyRecords] = useState([]); // Payment records per month
  const [storageType, setStorageType] = useState('checking...');

  // Storage helper functions
  const saveToStorage = (key, data) => {
    try {
      const jsonData = JSON.stringify(data);
      localStorage.setItem(key, jsonData);
      setStorageType('Local Storage 💾');
      return true;
    } catch (error) {
      console.error(`❌ Failed to save ${key}:`, error);
      return false;
    }
  };

  const loadFromStorage = (key) => {
    try {
      const localData = localStorage.getItem(key);
      if (localData) {
        return JSON.parse(localData);
      }
    } catch (error) {
      console.error(`Failed to load ${key}:`, error);
    }
    return null;
  };

  // Load and Migrate Data
  useEffect(() => {
    const loadData = () => {
      const savedMaster = loadFromStorage('masterDealers');
      const savedRecords = loadFromStorage('monthlyRecords');

      if (savedMaster && savedRecords) {
        // New format exists
        setMasterDealers(savedMaster);
        setMonthlyRecords(savedRecords);
        setStorageType('Local Storage 💾');
      } else {
        // Check for old format to migrate
        const oldData = loadFromStorage('dealersData');
        if (oldData && Array.isArray(oldData)) {
          console.log('Migrating old data...');

          // Extract unique dealers
          const uniqueDealersMap = new Map();
          const newRecords = [];

          oldData.forEach(d => {
            // Create master entry if not exists
            if (!uniqueDealersMap.has(d.name)) {
              uniqueDealersMap.set(d.name, {
                id: d.id, // Keep original ID if possible
                name: d.name,
                accountNo: d.accountNo,
                defaultAmount: d.amount,
                note: d.note
              });
            }

            // Create record
            newRecords.push({
              dealerId: uniqueDealersMap.get(d.name).id,
              month: d.month,
              amount: d.amount,
              given: d.given,
              note: d.note,
              updatedAt: Date.now()
            });
          });

          const newMasterDealers = Array.from(uniqueDealersMap.values());

          setMasterDealers(newMasterDealers);
          setMonthlyRecords(newRecords);

          // Save new format
          saveToStorage('masterDealers', newMasterDealers);
          saveToStorage('monthlyRecords', newRecords);
          localStorage.removeItem('dealersData'); // Cleanup old
          setStorageType('Migrated Data 💾');
        } else {
          // No data at all, set defaults
          const defaultDealers = [
            { id: 1, name: 'Rajesh Kumar', accountNo: 'ACC001', defaultAmount: 5000, note: 'Regular dealer' },
            { id: 2, name: 'Priya Sharma', accountNo: 'ACC002', defaultAmount: 7500, note: 'Will pay next week' },
            { id: 3, name: 'Amit Patel', accountNo: 'ACC003', defaultAmount: 6000, note: 'Regular dealer' },
          ];

          // Create initial records for current month
          const currentMonthStr = new Date().toISOString().slice(0, 7);
          const defaultRecords = [
            { dealerId: 1, month: currentMonthStr, amount: 5000, given: true, note: 'Paid on time' },
            { dealerId: 2, month: currentMonthStr, amount: 7500, given: false, note: 'Will pay next week' },
            { dealerId: 3, month: currentMonthStr, amount: 6000, given: true, note: 'Regular dealer' },
          ];

          setMasterDealers(defaultDealers);
          setMonthlyRecords(defaultRecords);
          saveToStorage('masterDealers', defaultDealers);
          saveToStorage('monthlyRecords', defaultRecords);
          setStorageType('Local Storage 💾');
        }
      }
      setIsLoading(false);
    };
    loadData();
  }, []);

  const [isEditing, setIsEditing] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDealer, setNewDealer] = useState({
    name: '',
    accountNo: '',
    amount: '',
    note: ''
  });

  const correctPassword = 'radha@1985';

  const handleLogin = () => {
    if (agentPassword === correctPassword) {
      setIsAgentLoggedIn(true);
      setAgentPassword('');
    } else {
      alert('Incorrect password! Try: radha@1985');
    }
  };

  const handleLogout = () => {
    setIsAgentLoggedIn(false);
    setShowPassword(false);
  };

  // Helper to get display data for current month
  const getDisplayDealers = () => {
    return masterDealers.map(dealer => {
      // Find record for this month
      const record = monthlyRecords.find(r => r.dealerId === dealer.id && r.month === currentMonth);

      if (record) {
        return { ...dealer, ...record, isRecord: true };
      } else {
        // Return default state for new month
        return {
          ...dealer,
          dealerId: dealer.id,
          month: currentMonth,
          amount: dealer.defaultAmount,
          given: false,
          note: dealer.note,
          isRecord: false
        };
      }
    });
  };

  const displayDealers = getDisplayDealers();

  const totalAmount = displayDealers.reduce((sum, d) => sum + (d.amount || 0), 0);
  const givenAmount = displayDealers.filter(d => d.given).reduce((sum, d) => sum + (d.amount || 0), 0);
  const pendingAmount = displayDealers.filter(d => !d.given).reduce((sum, d) => sum + (d.amount || 0), 0);

  const handleAdd = () => {
    if (!newDealer.name || !newDealer.accountNo || !newDealer.amount) {
      alert('Please fill all required fields');
      return;
    }

    const newId = Date.now();
    const dealer = {
      id: newId,
      name: newDealer.name,
      accountNo: newDealer.accountNo,
      defaultAmount: parseFloat(newDealer.amount),
      note: newDealer.note
    };

    // Add to master list
    const updatedMaster = [...masterDealers, dealer];
    setMasterDealers(updatedMaster);
    saveToStorage('masterDealers', updatedMaster);

    // Also create a record for CURRENT month so it shows up immediately with correct status
    const newRecord = {
      dealerId: newId,
      month: currentMonth,
      amount: parseFloat(newDealer.amount),
      given: false,
      note: newDealer.note
    };
    const updatedRecords = [...monthlyRecords, newRecord];
    setMonthlyRecords(updatedRecords);
    saveToStorage('monthlyRecords', updatedRecords);

    setNewDealer({ name: '', accountNo: '', amount: '', note: '' });
    setShowAddForm(false);
    alert('✅ Dealer added to Global List! They will appear in all months.');
  };

  const handleEdit = (id) => {
    setIsEditing(id);
  };

  const handleSave = (id) => {
    setIsEditing(null);
    alert('✅ Changes saved for this month!');
  };

  const handleDelete = (id) => {
    if (window.confirm('⚠️ DELETE GLOBAL DEALER?\n\nThis will remove the dealer from ALL months (past and future).\n\nAre you sure?')) {
      const updatedMaster = masterDealers.filter(d => d.id !== id);
      setMasterDealers(updatedMaster);
      saveToStorage('masterDealers', updatedMaster);

      // Optional: Cleanup records? Keeping them might be safer, but for now let's keep it clean
      const updatedRecords = monthlyRecords.filter(r => r.dealerId !== id);
      setMonthlyRecords(updatedRecords);
      saveToStorage('monthlyRecords', updatedRecords);

      alert('✅ Dealer deleted globally!');
    }
  };

  const updateRecord = (dealerId, updates) => {
    const existingRecordIndex = monthlyRecords.findIndex(r => r.dealerId === dealerId && r.month === currentMonth);

    let updatedRecords;
    if (existingRecordIndex >= 0) {
      // Update existing
      updatedRecords = [...monthlyRecords];
      updatedRecords[existingRecordIndex] = { ...updatedRecords[existingRecordIndex], ...updates };
    } else {
      // Create new record
      const dealer = masterDealers.find(d => d.id === dealerId);
      const newRecord = {
        dealerId: dealerId,
        month: currentMonth,
        amount: dealer.defaultAmount,
        given: false,
        note: dealer.note,
        ...updates
      };
      updatedRecords = [...monthlyRecords, newRecord];
    }

    setMonthlyRecords(updatedRecords);
    saveToStorage('monthlyRecords', updatedRecords);
  };

  const handleUpdate = (id, field, value) => {
    const val = field === 'amount' ? parseFloat(value) || 0 : value;
    updateRecord(id, { [field]: val });
  };

  const markAsPaid = (id) => {
    if (window.confirm('Mark this payment as received?')) {
      updateRecord(id, { given: true });
      alert('✅ Payment marked as received!');
    }
  };

  const markAsPending = (id) => {
    if (window.confirm('Mark this payment as pending?')) {
      updateRecord(id, { given: false });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-white mx-auto mb-4"></div>
          <div className="text-white text-2xl font-bold">Loading your data...</div>
        </div>
      </div>
    );
  }

  if (!isAgentLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center p-4 sm:p-6">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 sm:-top-40 -right-20 sm:-right-40 w-40 h-40 sm:w-80 sm:h-80 bg-white opacity-10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-20 sm:-bottom-40 -left-20 sm:-left-40 w-40 h-40 sm:w-80 sm:h-80 bg-white opacity-10 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-60 h-60 sm:w-96 sm:h-96 bg-white opacity-5 rounded-full blur-3xl"></div>
        </div>

        <div className="relative bg-white rounded-2xl shadow-2xl p-6 sm:p-10 w-full max-w-md backdrop-blur-xl bg-opacity-95">
          {/* Logo/Icon */}
          <div className="flex justify-center mb-4 sm:mb-6">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-3 sm:p-4 rounded-full">
              <Users size={40} className="text-white sm:w-12 sm:h-12" />
            </div>
          </div>

          {/* Header */}
          <div className="text-center mb-6 sm:mb-8">
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2 sm:mb-3">
              Agent Portal
            </h1>
            <p className="text-gray-600 text-base sm:text-lg">Dealer Management System</p>
            <div className="mt-3 sm:mt-4 h-1 w-16 sm:w-20 bg-gradient-to-r from-indigo-500 to-purple-500 mx-auto rounded-full"></div>
          </div>

          {/* Login Form */}
          <div className="space-y-5 sm:space-y-6">
            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Agent Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={agentPassword}
                  onChange={(e) => setAgentPassword(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                  placeholder="Enter your password"
                  className="w-full px-4 sm:px-5 py-3 sm:py-4 pr-12 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none transition-all text-base sm:text-lg"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  type="button"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              onClick={handleLogin}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 sm:py-4 rounded-xl font-bold text-base sm:text-lg hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 active:scale-95 transition-all shadow-lg hover:shadow-xl"
            >
              Login to Dashboard
            </button>

            {/* Demo credentials */}
            <div className="mt-5 sm:mt-6 p-3 sm:p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
              <p className="text-xs sm:text-sm text-gray-600 text-center">
                <span className="font-semibold text-indigo-600">Demo Credentials:</span>
              </p>
              <p className="text-center mt-2">
                <span className="font-mono bg-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-indigo-600 font-bold text-base sm:text-lg inline-block shadow-sm">
                  radha@1985
                </span>
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 sm:mt-8 text-center">
            <p className="text-xs text-gray-500">
              Secure agent authentication system
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-3 sm:p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 mb-4 sm:mb-6 border border-gray-100">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 sm:p-3 rounded-xl">
                <Users size={24} className="text-white sm:w-8 sm:h-8" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Dealer Management
                </h1>
                <p className="text-gray-600 mt-1 text-xs sm:text-sm">
                  Storage: <span className="font-semibold text-indigo-600">{storageType}</span> • Total Dealers: {masterDealers.length}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full sm:w-auto bg-gradient-to-r from-red-500 to-red-600 text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl font-semibold hover:from-red-600 hover:to-red-700 transition shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 text-sm sm:text-base"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Month Selection */}
        <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 mb-4 sm:mb-6 border border-gray-100">
          <label className="block text-gray-800 font-bold mb-2 sm:mb-3 text-base sm:text-lg">Select Month:</label>
          <input
            type="month"
            value={currentMonth}
            onChange={(e) => setCurrentMonth(e.target.value)}
            className="w-full sm:w-auto px-4 sm:px-5 py-2.5 sm:py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none text-base sm:text-lg font-semibold"
          />
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-4 sm:mb-6">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-6 text-white transform hover:scale-105 transition">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <h3 className="text-xs sm:text-sm md:text-lg font-semibold opacity-90">Total Dealers</h3>
              <Users size={18} className="opacity-80 sm:w-6 sm:h-6" />
            </div>
            <p className="text-2xl sm:text-3xl md:text-4xl font-bold">{displayDealers.length}</p>
          </div>
          <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-6 text-white transform hover:scale-105 transition">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <h3 className="text-xs sm:text-sm md:text-lg font-semibold opacity-90">Total Amount</h3>
              <DollarSign size={18} className="opacity-80 sm:w-6 sm:h-6" />
            </div>
            <p className="text-xl sm:text-2xl md:text-4xl font-bold">₹{totalAmount.toLocaleString()}</p>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-6 text-white transform hover:scale-105 transition">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <h3 className="text-xs sm:text-sm md:text-lg font-semibold opacity-90">Received</h3>
              <CheckCircle size={18} className="opacity-80 sm:w-6 sm:h-6" />
            </div>
            <p className="text-xl sm:text-2xl md:text-4xl font-bold">₹{givenAmount.toLocaleString()}</p>
          </div>
          <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-6 text-white transform hover:scale-105 transition">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <h3 className="text-xs sm:text-sm md:text-lg font-semibold opacity-90">Pending</h3>
              <XCircle size={18} className="opacity-80 sm:w-6 sm:h-6" />
            </div>
            <p className="text-xl sm:text-2xl md:text-4xl font-bold">₹{pendingAmount.toLocaleString()}</p>
          </div>
        </div>

        {/* Add Dealer Button */}
        <div className="mb-4 sm:mb-6">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="w-full sm:w-auto bg-gradient-to-r from-green-600 to-green-700 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl font-bold hover:from-green-700 hover:to-green-800 transition shadow-lg hover:shadow-xl flex items-center justify-center gap-2 sm:gap-3 transform hover:scale-105 active:scale-95 text-sm sm:text-base"
          >
            <Plus size={20} className="sm:w-6 sm:h-6" />
            Add New Dealer Information
          </button>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 md:p-8 mb-4 sm:mb-6 border border-gray-100">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
              <div className="bg-gradient-to-br from-green-500 to-green-600 p-2 rounded-lg">
                <Plus size={20} className="text-white sm:w-6 sm:h-6" />
              </div>
              Add New Dealer (Global)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Dealer Name *
                </label>
                <input
                  type="text"
                  placeholder="Enter dealer name"
                  value={newDealer.name}
                  onChange={(e) => setNewDealer({ ...newDealer, name: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none text-sm sm:text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Account Number *
                </label>
                <input
                  type="text"
                  placeholder="Enter account number"
                  value={newDealer.accountNo}
                  onChange={(e) => setNewDealer({ ...newDealer, accountNo: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none text-sm sm:text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Default Amount *
                </label>
                <input
                  type="number"
                  placeholder="Enter amount"
                  value={newDealer.amount}
                  onChange={(e) => setNewDealer({ ...newDealer, amount: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none text-sm sm:text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Add any notes"
                  value={newDealer.note}
                  onChange={(e) => setNewDealer({ ...newDealer, note: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none text-sm sm:text-base"
                />
              </div>
            </div>
            <div className="bg-blue-50 border-l-4 border-blue-500 p-3 sm:p-4 mt-4 sm:mt-6 rounded-r-xl">
              <p className="text-xs sm:text-sm text-blue-800">
                <strong>Note:</strong> This dealer will be added to the <strong>Global List</strong> and will appear in all months automatically.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mt-4 sm:mt-6">
              <button
                onClick={handleAdd}
                className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition shadow-lg flex items-center justify-center gap-2 transform hover:scale-105 active:scale-95 text-sm sm:text-base"
              >
                <Save size={18} className="sm:w-5 sm:h-5" />
                Save Dealer Globally
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="w-full sm:w-auto bg-gray-300 text-gray-700 px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-bold hover:bg-gray-400 transition flex items-center justify-center gap-2 active:scale-95 text-sm sm:text-base"
              >
                <X size={18} className="sm:w-5 sm:h-5" />
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Dealers Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                <tr>
                  <th className="px-3 sm:px-6 py-3 sm:py-5 text-left font-bold text-sm sm:text-base">Dealer Name</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-5 text-left font-bold text-sm sm:text-base">Account No</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-5 text-left font-bold text-sm sm:text-base">Amount</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-5 text-left font-bold text-sm sm:text-base">Payment Status</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-5 text-left font-bold text-sm sm:text-base">Note</th>
                  <th className="px-3 sm:px-6 py-3 sm:py-5 text-center font-bold text-sm sm:text-base">Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayDealers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                      <Users size={48} className="mx-auto mb-4 opacity-30" />
                      <p className="text-base sm:text-lg font-semibold">No dealers found. Add one to get started!</p>
                    </td>
                  </tr>
                ) : (
                  displayDealers.map((dealer, index) => (
                    <tr key={dealer.id} className={`${index % 2 === 0 ? 'bg-gray-50' : 'bg-white'} hover:bg-indigo-50 transition`}>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        {isEditing === dealer.id ? (
                          <input
                            type="text"
                            value={dealer.name}
                            onChange={(e) => handleUpdate(dealer.id, 'name', e.target.value)}
                            className="px-2 sm:px-3 py-1.5 sm:py-2 border-2 border-gray-300 rounded-lg w-full focus:border-indigo-500 focus:outline-none text-sm sm:text-base"
                            disabled // Disable name edit in monthly view to prevent global confusion
                            title="Edit name in global settings (Coming Soon)"
                          />
                        ) : (
                          <span className="font-bold text-gray-800 text-sm sm:text-base">{dealer.name}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <span className="text-gray-700 font-mono text-xs sm:text-sm">{dealer.accountNo}</span>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        {isEditing === dealer.id ? (
                          <input
                            type="number"
                            value={dealer.amount}
                            onChange={(e) => handleUpdate(dealer.id, 'amount', e.target.value)}
                            className="px-2 sm:px-3 py-1.5 sm:py-2 border-2 border-gray-300 rounded-lg w-full focus:border-indigo-500 focus:outline-none text-sm sm:text-base"
                          />
                        ) : (
                          <span className="font-bold text-indigo-600 text-sm sm:text-lg">₹{dealer.amount.toLocaleString()}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        {dealer.given ? (
                          <button
                            onClick={() => markAsPending(dealer.id)}
                            disabled={isEditing && isEditing !== dealer.id}
                            className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl font-bold transition bg-green-100 text-green-700 hover:bg-green-200 flex items-center gap-1 sm:gap-2 shadow-sm text-xs sm:text-sm active:scale-95"
                          >
                            <CheckCircle size={14} className="sm:w-4 sm:h-4" />
                            Paid
                          </button>
                        ) : (
                          <button
                            onClick={() => markAsPaid(dealer.id)}
                            disabled={isEditing && isEditing !== dealer.id}
                            className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl font-bold transition bg-red-100 text-red-700 hover:bg-red-200 flex items-center gap-1 sm:gap-2 shadow-sm text-xs sm:text-sm active:scale-95"
                          >
                            <XCircle size={14} className="sm:w-4 sm:h-4" />
                            Pending
                          </button>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        {isEditing === dealer.id ? (
                          <input
                            type="text"
                            value={dealer.note}
                            onChange={(e) => handleUpdate(dealer.id, 'note', e.target.value)}
                            className="px-2 sm:px-3 py-1.5 sm:py-2 border-2 border-gray-300 rounded-lg w-full focus:border-indigo-500 focus:outline-none text-sm sm:text-base"
                          />
                        ) : (
                          <span className="text-gray-600 text-xs sm:text-sm">{dealer.note || '-'}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <div className="flex justify-center gap-1.5 sm:gap-2">
                          {isEditing === dealer.id ? (
                            <button
                              onClick={() => handleSave(dealer.id)}
                              className="bg-gradient-to-r from-green-500 to-green-600 text-white p-2 sm:p-3 rounded-lg sm:rounded-xl hover:from-green-600 hover:to-green-700 transition shadow-lg transform hover:scale-110 active:scale-95"
                              title="Save"
                            >
                              <Save size={16} className="sm:w-4 sm:h-4" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleEdit(dealer.id)}
                              className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-2 sm:p-3 rounded-lg sm:rounded-xl hover:from-blue-600 hover:to-blue-700 transition shadow-lg transform hover:scale-110 active:scale-95"
                              title="Edit"
                            >
                              <Edit2 size={16} className="sm:w-4 sm:h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(dealer.id)}
                            className="bg-gradient-to-r from-red-500 to-red-600 text-white p-2 sm:p-3 rounded-lg sm:rounded-xl hover:from-red-600 hover:to-red-700 transition shadow-lg transform hover:scale-110 active:scale-95"
                            title="Delete Globally"
                          >
                            <Trash2 size={16} className="sm:w-4 sm:h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Status Lists */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6">
          {/* Paid List */}
          <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 border border-gray-100">
            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <div className="bg-gradient-to-br from-green-500 to-green-600 p-2 sm:p-3 rounded-xl">
                <CheckCircle size={20} className="text-white sm:w-6 sm:h-6" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-green-700">Payments Received</h3>
            </div>
            <div className="space-y-2 sm:space-y-3">
              {displayDealers.filter(d => d.given).length === 0 ? (
                <div className="text-center py-6 sm:py-8">
                  <XCircle size={40} className="mx-auto mb-2 sm:mb-3 text-gray-300 sm:w-12 sm:h-12" />
                  <p className="text-gray-500 font-semibold text-sm sm:text-base">No payments received yet</p>
                </div>
              ) : (
                displayDealers.filter(d => d.given).map(dealer => (
                  <div key={dealer.id} className="flex justify-between items-center p-3 sm:p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-xl border border-green-200 hover:shadow-md transition">
                    <span className="font-bold text-gray-800 text-sm sm:text-base truncate pr-2">{dealer.name}</span>
                    <span className="text-green-700 font-bold text-base sm:text-lg whitespace-nowrap">₹{dealer.amount.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pending List */}
          <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 border border-gray-100">
            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <div className="bg-gradient-to-br from-red-500 to-red-600 p-2 sm:p-3 rounded-xl">
                <XCircle size={20} className="text-white sm:w-6 sm:h-6" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-red-700">Pending Payments</h3>
            </div>
            <div className="space-y-2 sm:space-y-3">
              {displayDealers.filter(d => !d.given).length === 0 ? (
                <div className="text-center py-6 sm:py-8">
                  <CheckCircle size={40} className="mx-auto mb-2 sm:mb-3 text-gray-300 sm:w-12 sm:h-12" />
                  <p className="text-gray-500 font-semibold text-sm sm:text-base">All payments received!</p>
                </div>
              ) : (
                displayDealers.filter(d => !d.given).map(dealer => (
                  <div key={dealer.id} className="flex justify-between items-center p-3 sm:p-4 bg-gradient-to-r from-red-50 to-red-100 rounded-xl border border-red-200 hover:shadow-md transition">
                    <span className="font-bold text-gray-800 text-sm sm:text-base truncate pr-2">{dealer.name}</span>
                    <span className="text-red-700 font-bold text-base sm:text-lg whitespace-nowrap">₹{dealer.amount.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}