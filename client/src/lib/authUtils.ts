export function isUnauthorizedError(error: Error): boolean {
  return /^401: .*Unauthorized/.test(error.message);
}

export function redirectToLogin() {
  window.location.href = "/api/login";
}

export function handleUnauthorizedError(error: Error, showToast?: (toast: any) => void) {
  if (isUnauthorizedError(error)) {
    if (showToast) {
      showToast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
    }
    
    setTimeout(() => {
      redirectToLogin();
    }, 500);
    
    return true;
  }
  
  return false;
}
