const fs = require('fs');
const FormData = require('form-data');
const axios = require('axios');

async function testImport() {
    try {
        const form = new FormData();
        form.append('file', fs.createReadStream('./test_186_9.csv'));
        
        const response = await axios.post('http://localhost:3000/api/admin/import-users', form, {
            headers: {
                ...form.getHeaders(),
                'Authorization': 'Bearer admin_token'
            }
        });
        
        console.log('Import Response:', JSON.stringify(response.data, null, 2));
    } catch (error) {
        console.error('Import Error:', error.response?.data || error.message);
    }
}

testImport();