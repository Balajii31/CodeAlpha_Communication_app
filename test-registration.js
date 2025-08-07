const axios = require('axios');

async function testRegistration() {
  try {
    console.log('Testing registration endpoint...');
    
    const testUser = {
      username: 'testuser123',
      email: 'test@example.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User'
    };

    console.log('Sending registration request with data:', testUser);

    const response = await axios.post('http://localhost:5000/api/auth/register', testUser, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Registration successful!');
    console.log('Response:', response.data);

  } catch (error) {
    console.log('❌ Registration failed!');
    
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Error data:', JSON.stringify(error.response.data, null, 2));
      
      if (error.response.data.details) {
        console.log('\nValidation errors:');
        error.response.data.details.forEach(detail => {
          console.log(`- ${detail.field}: ${detail.message}`);
        });
      }
    } else {
      console.log('Network error:', error.message);
    }
  }
}

// Test with invalid data to see validation errors
async function testValidationErrors() {
  try {
    console.log('\n--- Testing validation errors ---');
    
    const invalidUser = {
      username: 'ab', // Too short
      email: 'invalid-email', // Invalid format
      password: '123', // Too short
      firstName: '', // Empty
      lastName: '' // Empty
    };

    console.log('Sending invalid registration request...');

    const response = await axios.post('http://localhost:5000/api/auth/register', invalidUser, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

  } catch (error) {
    console.log('Expected validation errors:');
    
    if (error.response && error.response.data.details) {
      error.response.data.details.forEach(detail => {
        console.log(`- ${detail.field}: ${detail.message}`);
      });
    } else {
      console.log('Unexpected error format:', error.response?.data);
    }
  }
}

// Run tests
testRegistration().then(() => {
  return testValidationErrors();
}).then(() => {
  console.log('\n--- Test completed ---');
}).catch(console.error);
