// Test script for normalizeScore function
function normalizeScore(raw, decimals = 2) {
    console.log(`Input: ${raw} (type: ${typeof raw})`);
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

// Test various score values
const testValues = [
    73.4,
    '73.4',
    '73.40',
    73.456789,
    '73.456789',
    158.9,
    '158.9',
    158.90,
    '158.90'
];

console.log('=== Testing normalizeScore function ===\n');

testValues.forEach((val, index) => {
    console.log(`Test ${index + 1}:`);
    const result = normalizeScore(val);
    console.log('---\n');
});