#!/usr/bin/env node

/**
 * Validates that all Convex query calls in the codebase
 * match actual query names in Convex files
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Extract all Convex query/mutation names
function getConvexFunctions() {
  const convexFiles = glob.sync('convex/**/*.ts', { 
    ignore: 'convex/_generated/**' 
  });
  
  const functions = new Set();
  
  convexFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    
    // Match export const functionName = query/mutation/action
    const matches = content.matchAll(
      /export\s+const\s+(\w+)\s*=\s*(query|mutation|action|internalQuery|internalMutation|internalAction)/g
    );
    
    const fileName = path.basename(file, '.ts');
    for (const match of matches) {
      functions.add(`${fileName}.${match[1]}`);
    }
  });
  
  return functions;
}

// Find all api.*.* calls in app code with location info
function findApiCalls() {
  const appFiles = glob.sync('app/**/*.{ts,tsx}');
  const apiCalls = new Map(); // Map of "module.function" -> [{file, line}]
  
  appFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Match api.module.function patterns (but not URLs)
      // Look for: import {api} or from api, or api as a variable
      if (!line.includes('http://') && !line.includes('https://')) {
        const matches = line.matchAll(/(?:^|[^/])api\.(\w+)\.(\w+)/g);
        
        for (const match of matches) {
          const key = `${match[1]}.${match[2]}`;
          if (!apiCalls.has(key)) {
            apiCalls.set(key, []);
          }
          apiCalls.get(key).push({
            file: file.replace(process.cwd() + '/', ''),
            line: index + 1,
            code: line.trim()
          });
        }
      }
    });
  });
  
  return apiCalls;
}

// Validate
function validate() {
  console.log('🔍 Validating Convex queries...\n');
  
  const convexFunctions = getConvexFunctions();
  const apiCalls = findApiCalls();
  
  const errors = [];
  let validCount = 0;
  
  for (const [call, locations] of apiCalls) {
    if (!convexFunctions.has(call)) {
      errors.push({
        call,
        locations
      });
    } else {
      validCount += locations.length;
    }
  }
  
  if (errors.length > 0) {
    console.error('❌ Found invalid Convex API calls:\n');
    
    errors.forEach(({ call, locations }) => {
      console.error(`\n❌ api.${call} - Function does not exist!`);
      locations.forEach(loc => {
        console.error(`   📍 ${loc.file}:${loc.line}`);
        console.error(`      ${loc.code}`);
      });
      
      // Suggest similar function names
      const [module] = call.split('.');
      const moduleFunctions = [...convexFunctions]
        .filter(fn => fn.startsWith(module + '.'))
        .map(fn => fn.split('.')[1]);
      
      if (moduleFunctions.length > 0) {
        console.error(`\n   💡 Did you mean one of these?`);
        moduleFunctions.forEach(fn => {
          console.error(`      api.${module}.${fn}`);
        });
      }
    });
    
    console.error('\n\n📋 Available Convex functions:');
    const moduleMap = new Map();
    
    [...convexFunctions].forEach(fn => {
      const [module, func] = fn.split('.');
      if (!moduleMap.has(module)) {
        moduleMap.set(module, []);
      }
      moduleMap.get(module).push(func);
    });
    
    [...moduleMap.entries()].sort().forEach(([module, funcs]) => {
      console.log(`\n  ${module}:`);
      funcs.sort().forEach(func => console.log(`    ✓ ${func}`));
    });
    
    console.error(`\n\n💡 To fix: Update your code to use the correct function names\n`);
    process.exit(1);
  } else {
    console.log(`✅ All ${validCount} Convex API calls are valid!`);
    console.log(`📊 Checked ${apiCalls.size} unique queries across ${glob.sync('app/**/*.{ts,tsx}').length} files`);
  }
}

validate();