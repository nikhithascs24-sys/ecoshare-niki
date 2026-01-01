const fetch = require('node-fetch'); // Assuming node-fetch is available or I can use http module. 
// Wait, the project is type: module in package.json, so I can use import or native fetch in Node 18+ (which user likely has).
// Let's use native fetch.

async function verify() {
    const API_URL = 'http://localhost:3000/api';

    console.log('--- Starting Verification ---');

    // 1. Get Users
    // We'll read db.json indirectly? No, just trust inputs for now or use existing IDs from my previous `read_file`.
    // User 'Tester': 35090ee8-1f99-4f35-b4a1-ed0fbcc84a8e
    // User 'panchami': d34af407-a106-47b4-b82a-ed50ee976a42

    const userId = "35090ee8-1f99-4f35-b4a1-ed0fbcc84a8e";
    const friendEmail = "panchami@gmail.com";

    // 2. Fetch User specific trips
    console.log('Fetching trips for user...');
    try {
        const res = await fetch(`${API_URL}/trips/user/${userId}`);
        const trips = await res.json();
        console.log(`User has ${trips.length} trips.`);

        let tripId = trips.length > 0 ? trips[0].id : null;

        if (!tripId) {
            console.log('Creating new trip for test...');
            const createRes = await fetch(`${API_URL}/trips`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: 'Verification Trip', destination: 'Test City', userId })
            });
            const newTrip = await createRes.json();
            tripId = newTrip.id;
        }

        console.log('Using Trip ID:', tripId);

        // 3. Add Friend (Member)
        console.log('Adding friend:', friendEmail);
        const addRes = await fetch(`${API_URL}/trips/${tripId}/add-member`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: friendEmail })
        });
        const addData = await addRes.json();
        console.log('Add Member Result:', addData);

        // 4. Add Eco Expense
        console.log('Adding Eco Expense...');
        const expRes = await fetch(`${API_URL}/expenses`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tripId,
                description: 'Eco Friendly Verify',
                amount: 100,
                payerId: userId,
                splitWith: [userId, "d34af407-a106-47b4-b82a-ed50ee976a42"], // Hardcoded friend ID from db.json
                isEcoFriendly: true
            })
        });
        const expense = await expRes.json();
        console.log('Expense Added:', expense.isEcoFriendly ? 'Verified EcoFriendly' : 'FAILED EcoFriendly');

    } catch (e) {
        console.error('Verification Error:', e);
    }
}

verify();
