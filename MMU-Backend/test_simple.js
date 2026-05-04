const https = require('https');
const fs = require('fs');

// Test: 186.9 dəyərini normalizeScore-a verək
function normalizeScore(raw, decimals = 2) {
    console.log(`normalizeScore input: ${raw} (type: ${typeof raw})`);
    if (raw === null || raw === undefined || raw === '') {
        console.log('Result: null (empty input)');
        return null;
    }
    let num = typeof raw === 'number' ? raw : parseFloat(raw);
    console.log(`After parseFloat: ${num} (type: ${typeof num})`);
    if (isNaN(num)) {
        console.log('Result: null (NaN)');
        return null;
    }
    const result = parseFloat(num.toFixed(decimals));
    console.log(`Final result: ${result} (type: ${typeof result})`);
    return result;
}

console.log('=== Testing 186.9 value ===');
const testValue = '186.9';
const result = normalizeScore(testValue);
console.log(`Final test result: ${result}`);

console.log('\n=== Testing various edge cases ===');
const testCases = ['186.9', 186.9, '186.94', 186.94, '186.951', 186.951];
testCases.forEach((val, i) => {
    console.log(`\nTest ${i + 1}:`);
    normalizeScore(val);
});