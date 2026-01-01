import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import './TripDetail.css';

export default function TripDetail({ tripId, onBack }) {
    const [trip, setTrip] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [settlement, setSettlement] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('expenses'); // expenses | settlement
    const [showExpenseForm, setShowExpenseForm] = useState(false);
    const { user } = useAuth();

    // Expense Form State
    const [desc, setDesc] = useState('');
    const [amount, setAmount] = useState('');
    const [isEco, setIsEco] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [selectedPayer, setSelectedPayer] = useState('');
    const [selectedSplit, setSelectedSplit] = useState([]); // Array of IDs
    const [ecoCategory, setEcoCategory] = useState('');

    const ECO_CATEGORIES = [
        "Public Transport / Carpool",
        "Eco-Friendly Stay",
        "Vegan / Locally Sourced Meal",
        "Zero Waste Activity",
        "Carbon Offset Purchase",
        "Other Sustainable Choice"
    ];


    const API_URL = 'http://localhost:3000/api';

    useEffect(() => {
        fetchTripData();
    }, [tripId]);

    const fetchTripData = async () => {
        setLoading(true);
        try {
            const tripRes = await fetch(`${API_URL}/trips/${tripId}`);
            if (tripRes.ok) setTrip(await tripRes.json());

            const expRes = await fetch(`${API_URL}/expenses/${tripId}`);
            if (expRes.ok) setExpenses(await expRes.json());

            const setRes = await fetch(`${API_URL}/trips/${tripId}/summary`);
            if (setRes.ok) setSettlement(await setRes.json());

        } catch (e) { console.error(e); }
        setLoading(false);
    };

    const code = trip ? trip.shareCode : '';

    const handleAddExpense = async (e) => {
        e.preventDefault();
        if (!amount || !desc) return;
        if (isEco && !ecoCategory) {
            alert("Please select a sustainability category to verify this expense.");
            return;
        }

        // Use selected split or default to all
        const finalSplit = selectedSplit.length > 0 ? selectedSplit : trip.members.map(m => m.id);
        const finalPayer = selectedPayer || user.id;

        try {
            const res = await fetch(`${API_URL}/expenses`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tripId,
                    description: desc,
                    amount,
                    payerId: finalPayer,
                    splitWith: finalSplit,
                    isEcoFriendly: isEco,
                    ecoCategory: isEco ? ecoCategory : null
                })
            });

            if (res.ok) {
                setShowExpenseForm(false);
                setShowExpenseForm(false);
                setDesc(''); setAmount(''); setIsEco(false); setEcoCategory('');
                setSelectedPayer(''); setSelectedSplit([]);
                fetchTripData(); // Refresh all
            }
        } catch (e) { console.error(e); }
    };

    const toggleSplitUser = (uid) => {
        if (selectedSplit.includes(uid)) {
            setSelectedSplit(selectedSplit.filter(id => id !== uid));
        } else {
            setSelectedSplit([...selectedSplit, uid]);
        }
    };

    const openExpenseForm = () => {
        setShowExpenseForm(true);
        // Default to current user and all members checked
        setSelectedPayer(user.id);
        setSelectedSplit(trip.members.map(m => m.id));
    };

    const handleInviteMember = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${API_URL}/trips/${tripId}/add-member`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: inviteEmail })
            });

            if (res.ok) {
                setInviteEmail('');
                fetchTripData();
            } else {
                alert('User not found or error adding member');
            }
        } catch (e) { console.error(e); }
    };

    const handleDeleteTrip = async () => {
        if (!confirm('Are you sure you want to delete this trip associated expenses? This cannot be undone.')) return;
        try {
            await fetch(`${API_URL}/trips/${tripId}`, { method: 'DELETE' });
            onBack();
        } catch (e) { console.error(e); }
    };

    const handleDeleteExpense = async (expId) => {
        if (!confirm('Delete this expense? Green points will be reversed.')) return;
        try {
            await fetch(`${API_URL}/expenses/${expId}`, { method: 'DELETE' });
            fetchTripData();
        } catch (e) { console.error(e); }
    };

    const handleRemoveMember = async (memberId) => {
        if (!confirm('Remove this member from the trip?')) return;
        try {
            await fetch(`${API_URL}/trips/${tripId}/members/${memberId}`, { method: 'DELETE' });
            fetchTripData();
        } catch (e) { console.error(e); }
    };

    if (loading) return <div className="p-4">Loading...</div>;
    if (!trip) return <div className="p-4">Trip not found</div>;

    return (
        <div className="trip-detail">
            <button className="btn btn-secondary" style={{ marginBottom: '1rem' }} onClick={onBack}>&larr; Back to Trips</button>
            <div className="trip-header-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', width: '100%' }}>
                    <div>
                        <h1>{trip.name}</h1>
                        <p className="trip-invite">
                            Share Code: <span className="code-badge">{code}</span>
                            <button className="copy-btn" onClick={() => navigator.clipboard.writeText(code)}>📋</button>
                        </p>
                    </div>
                    <button className="btn-text delete-btn" onClick={handleDeleteTrip} style={{ color: '#ef4444', fontSize: '0.9rem' }}>
                        🗑️ Delete Trip
                    </button>
                </div>
                <div className="members-list">
                    {trip.members.map(m => (
                        <div key={m.id} className="member-avatar-wrapper" style={{ position: 'relative', display: 'inline-block' }}>
                            <div className="member-avatar" title={m.name}>
                                {m.name.charAt(0).toUpperCase()}
                            </div>
                            <button
                                className="remove-member-btn"
                                onClick={() => handleRemoveMember(m.id)}
                                title="Remove User"
                                style={{
                                    position: 'absolute', top: -5, right: -5, background: 'red', color: 'white',
                                    border: 'none', borderRadius: '50%', width: '16px', height: '16px',
                                    fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                                }}
                            >
                                &times;
                            </button>
                        </div>
                    ))}
                    <form onSubmit={handleInviteMember} className="invite-form-inline">
                        <input
                            type="email"
                            placeholder="Add friend by email..."
                            value={inviteEmail}
                            onChange={e => setInviteEmail(e.target.value)}
                            style={{ padding: '4px', borderRadius: '4px', border: '1px solid #ccc', fontSize: '12px' }}
                        />
                        <button type="submit" className="btn-small">+</button>
                    </form>
                </div>
            </div>

            <div className="trip-tabs">
                <button className={activeTab === 'expenses' ? 'active' : ''} onClick={() => setActiveTab('expenses')}>Expenses</button>
                <button className={activeTab === 'settlement' ? 'active' : ''} onClick={() => setActiveTab('settlement')}>Settle Up</button>
            </div>

            <div className="trip-content">
                {activeTab === 'expenses' && (
                    <>
                        <div className="expenses-actions">
                            <h3>All Expenses</h3>
                            <button className="btn btn-primary" onClick={openExpenseForm}>+ Add Expense</button>
                        </div>

                        {showExpenseForm && (
                            <div className="expense-form-card">
                                <form onSubmit={handleAddExpense}>
                                    <div className="form-group-row">
                                        <input type="text" placeholder="Description" className="input" value={desc} onChange={e => setDesc(e.target.value)} required />
                                        <input type="number" placeholder="Amount" className="input" value={amount} onChange={e => setAmount(e.target.value)} required />
                                    </div>

                                    <div className="form-group-row" style={{ marginTop: '1rem' }}>
                                        <label style={{ fontSize: '0.9rem', color: '#666' }}>Paid By:</label>
                                        <select
                                            className="input"
                                            value={selectedPayer}
                                            onChange={e => setSelectedPayer(e.target.value)}
                                            style={{ flex: 1 }}
                                        >
                                            {trip.members.map(m => (
                                                <option key={m.id} value={m.id}>{m.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="split-section" style={{ marginTop: '1rem', borderTop: '1px solid #eee', paddingTop: '0.5rem' }}>
                                        <label style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Split With:</label>
                                        <div className="split-checks" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.5rem', marginTop: '0.5rem' }}>
                                            {trip.members.map(m => (
                                                <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.9rem' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedSplit.includes(m.id)}
                                                        onChange={() => toggleSplitUser(m.id)}
                                                    />
                                                    {m.name}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <p className="hint-text" style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.5rem' }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={isEco} onChange={e => setIsEco(e.target.checked)} />
                                            Is this sustainable? (Earn Green Points!)
                                        </label>
                                    </p>

                                    {isEco && (
                                        <div className="form-group-row" style={{ marginTop: '0.5rem', background: '#f0fdf4', padding: '0.5rem', borderRadius: '4px' }}>
                                            <label style={{ fontSize: '0.85rem', display: 'block', marginBottom: '4px', color: '#166534' }}>
                                                Select Verification Category: <span style={{ color: 'red' }}>*</span>
                                            </label>
                                            <select
                                                className="input"
                                                value={ecoCategory}
                                                onChange={e => setEcoCategory(e.target.value)}
                                                required={isEco}
                                                style={{ width: '100%', border: '1px solid #4ade80' }}
                                            >
                                                <option value="">-- Select Reason --</option>
                                                {ECO_CATEGORIES.map(cat => (
                                                    <option key={cat} value={cat}>{cat}</option>
                                                ))}
                                            </select>
                                            <small style={{ color: '#15803d', fontSize: '0.75rem' }}>✅ Verified: +50 pts per person</small>
                                        </div>
                                    )}

                                    <div className="form-actions">
                                        <button type="button" onClick={() => setShowExpenseForm(false)} className="btn btn-secondary">Cancel</button>
                                        <button type="submit" className="btn btn-primary">Save Expense</button>
                                    </div>
                                </form>
                            </div>
                        )}

                        <ul className="expense-list-detail">
                            {expenses.map(exp => {
                                const payerName = trip.members.find(m => m.id === exp.payerId)?.name || 'Unknown';
                                return (
                                    <li key={exp.id} className="expense-row">
                                        <div className="exp-icon">{exp.isEcoFriendly ? '🌱' : '💰'}</div>
                                        <div className="exp-info">
                                            <h4>{exp.description}</h4>
                                            <p>Paid by <strong>{payerName}</strong> for everyone</p>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                            <div className="exp-amount">${exp.amount.toFixed(2)}</div>
                                            <button
                                                onClick={() => handleDeleteExpense(exp.id)}
                                                title="Delete Expense"
                                                style={{ border: 'none', background: 'transparent', cursor: 'pointer', opacity: 0.5 }}
                                            >
                                                ❌
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </>
                )}

                {activeTab === 'settlement' && settlement && (
                    <>
                        <div className="settlement-view">
                            <h3>Balances</h3>
                            <div className="balance-grid">
                                {Object.keys(settlement.balances).map(uid => {
                                    const userObj = trip.members.find(m => m.id === uid);
                                    const bal = settlement.balances[uid];
                                    if (!userObj) return null;
                                    return (
                                        <div key={uid} className={`balance-card ${bal >= 0 ? 'pos' : 'neg'}`}>
                                            <span>{userObj.name}</span>
                                            <strong>{bal >= 0 ? '+' : ''}{bal.toFixed(2)}</strong>
                                        </div>
                                    );
                                })}
                            </div>

                            <h3>How to Settle Up</h3>
                            <ul className="debt-list">
                                {settlement.debts.length === 0 ? <p>All settled up!</p> : settlement.debts.map((d, i) => {
                                    const fromName = trip.members.find(m => m.id === d.from)?.name;
                                    const toName = trip.members.find(m => m.id === d.to)?.name;
                                    return (
                                        <li key={i} className="debt-item">
                                            <strong>{fromName}</strong> pays <strong>{toName}</strong>: <span className="money">${d.amount}</span>
                                        </li>
                                    )
                                })}
                            </ul>
                        </div>

                        <div className="points-summary" style={{ marginTop: '2rem' }}>
                            <h3>Green Points Earned (This Trip)</h3>
                            <div className="balance-grid">
                                {trip.members.map(m => {
                                    // Calculate points for this trip
                                    const points = expenses
                                        .filter(e => e.isEcoFriendly && (e.splitWith || []).includes(m.id))
                                        .length * 50;

                                    return (
                                        <div key={m.id} className="balance-card pos">
                                            <span>{m.name}</span>
                                            <strong>+{points} 🌿</strong>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div >
    );
}
