export const validateSQLInjection = (text: string): boolean => {
  const sqlCommands = [
    'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE',
    'ALTER', 'EXECUTE', 'DATABASE', 'VIEW'
  ];
  
  const upperText = text.toUpperCase();
  
  return sqlCommands.some(command => 
    upperText.includes(command) || 
    upperText.includes(command + ' ') ||
    upperText.includes(' ' + command)
  );
};