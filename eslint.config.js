import ts from 'typescript-eslint'
export default ts.config({ignores:['.cache/**','dist/**','node_modules/**']}, ...ts.configs.recommended, {rules:{'no-empty':'error','@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_'}],'prefer-const':'off'}})
