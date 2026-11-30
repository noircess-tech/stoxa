export function greeting(firstName, date = new Date()) {
  const hour = date.getHours()
  const salutation = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return firstName?.trim() ? salutation + ', ' + firstName.trim() : salutation
}

export function accountName(account) {
  return [account?.firstName, account?.lastName].map(name => name?.trim()).filter(Boolean).join(' ')
}
