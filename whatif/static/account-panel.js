// Shared account controls for both editions of What If.
const WHATIF_ACCOUNT_COPY = {
  en: {
    ua_signin: "Sign in",
    ua_account: "Unfoldia Lab Account",
    ua_sub: "Play as a guest, or sign in with your Unfoldia Lab account.",
    ua_tab_code: "Email Code",
    ua_tab_pw: "Password",
    ua_tab_reg: "Sign Up",
    ua_code_hint: "We will email you a 6-digit code. Works with any inbox (QQ, 163, Gmail, Outlook), no password needed.",
    ua_email_ph: "Email address",
    ua_ident_ph: "Email or username",
    ua_handle_ph: "Username (letters, numbers, _ )",
    ua_pw_ph: "Password (8+ chars)",
    ua_send_code: "Send 6-digit code",
    ua_verify_btn: "Verify & Sign in",
    ua_resend: "Send a new code",
    ua_resend_wait: "Resend in {s}s",
    ua_trust: "Trust this device for 30 days",
    ua_back: "Use a different email",
    ua_login_btn: "Sign in",
    ua_reg_btn: "Create Unfoldia Lab Account",
    ua_forgot: "Forgot password?",
    ua_forgot_sent: "If that email is registered, a reset link is on its way.",
    ua_verify_sent: "Check your email to confirm your address before signing in.",
    ua_resend_verify: "Resend confirmation email",
    ua_or_email: "or continue with email",
    ua_signout: "Sign out",
    ua_credits: "credits",
    ua_quota_left: "left today",
    ua_sync_cta: "Sign in to view your account credits.",
  },
  zh: {
    ua_signin: "登录",
    ua_account: "Unfoldia Lab 账户",
    ua_sub: "可作为访客游玩，也可以使用 Unfoldia Lab 账户登录。",
    ua_tab_code: "邮箱验证码",
    ua_tab_pw: "密码登录",
    ua_tab_reg: "免费注册",
    ua_code_hint: "我们会向你的邮箱发送 6 位验证码。支持 QQ、163、Gmail、校园邮箱，无需密码与科学上网。",
    ua_email_ph: "邮箱地址",
    ua_ident_ph: "邮箱或用户名",
    ua_handle_ph: "用户名（字母、数字、_）",
    ua_pw_ph: "密码（至少 8 位）",
    ua_send_code: "发送 6 位验证码",
    ua_verify_btn: "验证并登录",
    ua_resend: "重新发送验证码",
    ua_resend_wait: "{s} 秒后可重发",
    ua_trust: "30 天内在此设备上免验证",
    ua_back: "换一个邮箱",
    ua_login_btn: "登录",
    ua_reg_btn: "创建 Unfoldia Lab 账户",
    ua_forgot: "忘记密码？",
    ua_forgot_sent: "如果该邮箱已注册，重置链接已发送。",
    ua_verify_sent: "请先打开邮箱中的确认链接完成验证。",
    ua_resend_verify: "重新发送确认邮件",
    ua_or_email: "或使用邮箱继续",
    ua_signout: "退出登录",
    ua_credits: "积分",
    ua_quota_left: "今日剩余",
    ua_sync_cta: "登录后可查看账户点数。",
  },
  id: {
    ua_signin: "Masuk",
    ua_account: "Akun Unfoldia Lab",
    ua_sub: "Anda bisa bermain sebagai tamu atau masuk dengan akun Unfoldia Lab.",
    ua_tab_code: "Kode Email",
    ua_tab_pw: "Kata Sandi",
    ua_tab_reg: "Daftar",
    ua_code_hint: "Kami kirim kode 6 digit ke email Anda. Mendukung semua email tanpa perlu kata sandi.",
    ua_email_ph: "Alamat email",
    ua_ident_ph: "Email atau nama pengguna",
    ua_handle_ph: "Nama pengguna (huruf, angka, _)",
    ua_pw_ph: "Kata sandi (min 8 karakter)",
    ua_send_code: "Kirim kode 6 digit",
    ua_verify_btn: "Verifikasi & Masuk",
    ua_resend: "Kirim kode baru",
    ua_resend_wait: "Kirim ulang dalam {s} dtk",
    ua_trust: "Percayai perangkat ini 30 hari",
    ua_back: "Pakai email lain",
    ua_login_btn: "Masuk",
    ua_reg_btn: "Buat Akun Unfoldia Lab",
    ua_forgot: "Lupa kata sandi?",
    ua_forgot_sent: "Jika email terdaftar, tautan reset sedang dikirim.",
    ua_verify_sent: "Silakan cek email Anda untuk konfirmasi sebelum masuk.",
    ua_resend_verify: "Kirim ulang email konfirmasi",
    ua_or_email: "atau lanjutkan dengan email",
    ua_signout: "Keluar",
    ua_credits: "kredit",
    ua_quota_left: "sisa hari ini",
    ua_sync_cta: "Masuk untuk melihat kredit akun Anda.",
  },
  vi: {
    ua_signin: "Đăng nhập",
    ua_account: "Tài khoản Unfoldia Lab",
    ua_sub: "Bạn có thể chơi với tư cách khách hoặc đăng nhập bằng tài khoản Unfoldia Lab.",
    ua_tab_code: "Mã Email",
    ua_tab_pw: "Mật khẩu",
    ua_tab_reg: "Đăng ký",
    ua_code_hint: "Chúng tôi sẽ gửi mã 6 chữ số qua email. Không cần mật khẩu.",
    ua_email_ph: "Địa chỉ email",
    ua_ident_ph: "Email hoặc tên người dùng",
    ua_handle_ph: "Tên người dùng",
    ua_pw_ph: "Mật khẩu (tối thiểu 8 ký tự)",
    ua_send_code: "Gửi mã 6 chữ số",
    ua_verify_btn: "Xác minh & Đăng nhập",
    ua_resend: "Gửi mã mới",
    ua_resend_wait: "Gửi lại sau {s} giây",
    ua_trust: "Tin cậy thiết bị này 30 ngày",
    ua_back: "Dùng email khác",
    ua_login_btn: "Đăng nhập",
    ua_reg_btn: "Tạo Tài khoản Unfoldia Lab",
    ua_forgot: "Quên mật khẩu?",
    ua_forgot_sent: "Nếu email đã đăng ký, liên kết đặt lại đang được gửi.",
    ua_verify_sent: "Hãy xác nhận email trước khi đăng nhập.",
    ua_resend_verify: "Gửi lại email xác nhận",
    ua_or_email: "hoặc tiếp tục bằng email",
    ua_signout: "Đăng xuất",
    ua_credits: "tín dụng",
    ua_quota_left: "còn lại hôm nay",
    ua_sync_cta: "Đăng nhập để xem số tín dụng trong tài khoản.",
  },
  ja: {
    ua_signin: "ログイン",
    ua_account: "Unfoldia Lab アカウント",
    ua_sub: "ゲストとして遊ぶか、Unfoldia Lab アカウントでログインできます。",
    ua_tab_code: "メールコード",
    ua_tab_pw: "パスワード",
    ua_tab_reg: "新規登録",
    ua_code_hint: "6桁の認証コードをメールでお送りします。パスワード不要で利用できます。",
    ua_email_ph: "メールアドレス",
    ua_ident_ph: "メールまたはユーザー名",
    ua_handle_ph: "ユーザー名（英数字と _）",
    ua_pw_ph: "パスワード（8文字以上）",
    ua_send_code: "6桁コードを送信",
    ua_verify_btn: "認証してログイン",
    ua_resend: "コードを再送信",
    ua_resend_wait: "{s}秒後に再送可能",
    ua_trust: "この端末を30日間信頼する",
    ua_back: "別のメールを使う",
    ua_login_btn: "ログイン",
    ua_reg_btn: "Unfoldia Lab アカウントを作成",
    ua_forgot: "パスワードをお忘れですか？",
    ua_forgot_sent: "登録済みの場合、リセット用リンクを送信しました。",
    ua_verify_sent: "ログイン前に確認メールのリンクを開いてください。",
    ua_resend_verify: "確認メールを再送信",
    ua_or_email: "またはメールで続行",
    ua_signout: "ログアウト",
    ua_credits: "クレジット",
    ua_quota_left: "本日の残り",
    ua_sync_cta: "ログインしてアカウントのクレジットを確認できます。",
  },
  ko: {
    ua_signin: "로그인",
    ua_account: "Unfoldia Lab 계정",
    ua_sub: "게스트로 플레이하거나 Unfoldia Lab 계정으로 로그인하세요.",
    ua_tab_code: "이메일 코드",
    ua_tab_pw: "비밀번호",
    ua_tab_reg: "회원가입",
    ua_code_hint: "이메일로 6자리 인증 코드를 보내드립니다. 비밀번호 없이 간편하게 로그인하세요.",
    ua_email_ph: "이메일 주소",
    ua_ident_ph: "이메일 또는 사용자명",
    ua_handle_ph: "사용자명 (영문, 숫자, _)",
    ua_pw_ph: "비밀번호 (8자 이상)",
    ua_send_code: "6자리 코드 전송",
    ua_verify_btn: "인증 및 로그인",
    ua_resend: "새 코드 전송",
    ua_resend_wait: "{s}초 후 재전송",
    ua_trust: "30일 동안 이 기기 신뢰",
    ua_back: "다른 이메일 사용",
    ua_login_btn: "로그인",
    ua_reg_btn: "Unfoldia Lab 계정 만들기",
    ua_forgot: "비밀번호를 잊으셨나요?",
    ua_forgot_sent: "등록된 이메일이라면 재설정 링크가 전송되었습니다.",
    ua_verify_sent: "로그인하기 전에 이메일 확인 링크를 열어주세요.",
    ua_resend_verify: "확인 이메일 재전송",
    ua_or_email: "또는 이메일로 계속",
    ua_signout: "로그아웃",
    ua_credits: "크레딧",
    ua_quota_left: "오늘 남음",
    ua_sync_cta: "로그인하여 계정 크레딧을 확인하세요.",
  },
  es: {
    ua_signin: "Iniciar sesión",
    ua_account: "Cuenta Unfoldia Lab",
    ua_sub: "Juega como invitado o inicia sesión con tu cuenta de Unfoldia Lab.",
    ua_tab_code: "Código Email",
    ua_tab_pw: "Contraseña",
    ua_tab_reg: "Registrarse",
    ua_code_hint: "Enviaremos un código de 6 dígitos a tu correo, sin necesidad de contraseña.",
    ua_email_ph: "Correo electrónico",
    ua_ident_ph: "Correo o usuario",
    ua_handle_ph: "Usuario (letras, números, _)",
    ua_pw_ph: "Contraseña (8+ caracteres)",
    ua_send_code: "Enviar código de 6 dígitos",
    ua_verify_btn: "Verificar y entrar",
    ua_resend: "Enviar nuevo código",
    ua_resend_wait: "Reenviar en {s}s",
    ua_trust: "Confiar en este dispositivo 30 días",
    ua_back: "Usar otro correo",
    ua_login_btn: "Iniciar sesión",
    ua_reg_btn: "Crear Cuenta Unfoldia Lab",
    ua_forgot: "¿Olvidaste tu contraseña?",
    ua_forgot_sent: "Si el correo está registrado, enviamos un enlace de recuperación.",
    ua_verify_sent: "Revisa tu correo para confirmar tu dirección antes de entrar.",
    ua_resend_verify: "Reenviar correo de confirmación",
    ua_or_email: "o continuar con correo",
    ua_signout: "Salir",
    ua_credits: "créditos",
    ua_quota_left: "restantes hoy",
    ua_sync_cta: "Inicia sesión para ver tus créditos.",
  },
  fr: {
    ua_signin: "Connexion",
    ua_account: "Compte Unfoldia Lab",
    ua_sub: "Jouez en tant qu’invité ou connectez-vous à votre compte Unfoldia Lab.",
    ua_tab_code: "Code Email",
    ua_tab_pw: "Mot de passe",
    ua_tab_reg: "S'inscrire",
    ua_code_hint: "Nous enverrons un code à 6 chiffres par e-mail, sans mot de passe requis.",
    ua_email_ph: "Adresse e-mail",
    ua_ident_ph: "E-mail ou identifiant",
    ua_handle_ph: "Identifiant (lettres, chiffres, _)",
    ua_pw_ph: "Mot de passe (8+ caractères)",
    ua_send_code: "Envoyer le code à 6 chiffres",
    ua_verify_btn: "Vérifier et entrer",
    ua_resend: "Renvoyer un code",
    ua_resend_wait: "Renvoyer dans {s}s",
    ua_trust: "Faire confiance à cet appareil 30 jours",
    ua_back: "Utiliser un autre e-mail",
    ua_login_btn: "Se connecter",
    ua_reg_btn: "Créer un Compte Unfoldia Lab",
    ua_forgot: "Mot de passe oublié ?",
    ua_forgot_sent: "Si cet e-mail existe, un lien de réinitialisation a été envoyé.",
    ua_verify_sent: "Vérifiez votre boîte mail pour confirmer votre adresse.",
    ua_resend_verify: "Renvoyer l'e-mail de confirmation",
    ua_or_email: "ou continuer par e-mail",
    ua_signout: "Déconnexion",
    ua_credits: "crédits",
    ua_quota_left: "restants aujourd'hui",
    ua_sync_cta: "Connectez-vous pour consulter vos crédits.",
  },
  de: {
    ua_signin: "Anmelden",
    ua_account: "Unfoldia Lab-Konto",
    ua_sub: "Spiele als Gast oder melde dich mit deinem Unfoldia Lab-Konto an.",
    ua_tab_code: "E-Mail-Code",
    ua_tab_pw: "Passwort",
    ua_tab_reg: "Registrieren",
    ua_code_hint: "Wir senden Ihnen einen 6-stelligen Code per E-Mail, ganz ohne Passwort.",
    ua_email_ph: "E-Mail-Adresse",
    ua_ident_ph: "E-Mail oder Benutzername",
    ua_handle_ph: "Benutzername (Buchstaben, Zahlen, _)",
    ua_pw_ph: "Passwort (mind. 8 Zeichen)",
    ua_send_code: "6-stelligen Code senden",
    ua_verify_btn: "Bestätigen & anmelden",
    ua_resend: "Neuen Code senden",
    ua_resend_wait: "Erneut senden in {s}s",
    ua_trust: "Diesem Gerät 30 Tage vertrauen",
    ua_back: "Andere E-Mail nutzen",
    ua_login_btn: "Anmelden",
    ua_reg_btn: "Unfoldia Lab-Konto erstellen",
    ua_forgot: "Passwort vergessen?",
    ua_forgot_sent: "Falls registriert, wurde ein Link zum Zurücksetzen gesendet.",
    ua_verify_sent: "Bitte bestätigen Sie Ihre E-Mail-Adresse vor der Anmeldung.",
    ua_resend_verify: "Bestätigungs-E-Mail erneut senden",
    ua_or_email: "oder mit E-Mail fortfahren",
    ua_signout: "Abmelden",
    ua_credits: "Credits",
    ua_quota_left: "heute übrig",
    ua_sync_cta: "Melde dich an, um dein Guthaben anzusehen.",
  },
};

function whatIfAccountPanel() {
  return {
    ua: {
      open: false, tab: "code", step: "form", ident: "", email: "", handle: "", password: "",
      code: "", challenge: "", sentTo: "", remember: true, via: "passwordless",
      busy: false, err: "", note: "", cooldown: 0, _tm: null,
      googleState: "wait", user: null, quota: null, ready: false, loginCodeOn: true, needsVerifyEmail: "",
    },
    clearRetiredLogin() {
      try {
        const url = new URL(location.href);
        if (sessionStorage.getItem("wi_zh_oauth_pending") &&
            (url.searchParams.has("code") || url.searchParams.has("error"))) {
          for (const key of ["code", "state", "error", "error_description"]) url.searchParams.delete(key);
          history.replaceState(history.state, "", url.pathname + url.search + url.hash);
        }
      } catch { /* unavailable history or storage */ }
      // Only the former Zhihu login's admin token belongs to this retired session.
      try {
        const old = JSON.parse(sessionStorage.getItem("wi_zh_oauth") || "null");
        if (old?.adminToken && sessionStorage.getItem("wi_adm_tok") === old.adminToken) {
          sessionStorage.removeItem("wi_adm_tok");
        }
      } catch { /* invalid legacy data */ }
      try {
        sessionStorage.removeItem("wi_zh_oauth");
        sessionStorage.removeItem("wi_zh_oauth_pending");
        sessionStorage.removeItem("wi_zh_guest");
        localStorage.removeItem("wi_zh_oauth");
      } catch { /* storage is optional */ }
    },
    initUnfoldiaAccount() {
      const UA = window.UnfoldiaAccountV2;
      if (!UA) return;
      const cached = UA.getCachedMe();
      if (cached && cached.user) {
        this.ua.user = cached.user;
        this.ua.quota = cached.quota || null;
      }
      const cfg = UA.cachedConfig();
      if (typeof cfg.login_code === "boolean") this.ua.loginCodeOn = cfg.login_code;
      if (UA.isGoogleUnavailable()) this.ua.googleState = "off";
      UA.getConfig().then((c) => {
        if (c && typeof c.login_code === "boolean") {
          this.ua.loginCodeOn = c.login_code;
          if (!c.login_code && this.ua.tab === "code") this.ua.tab = "pw";
        }
      }).catch(() => undefined);
      UA.refreshMe().then((me) => {
        if (me) {
          this.ua.user = me.user || null;
          this.ua.quota = me.quota || null;
        }
        this.ua.ready = true;
      }).catch(() => { this.ua.ready = true; });
      setTimeout(() => { if (!this.ua.user) UA.preload(); }, 1200);
    },
    uaDisplayName() {
      const UA = window.UnfoldiaAccountV2;
      return (UA && this.ua.user) ? UA.displayName(this.ua.user) : "";
    },
    openUaModal(tab) {
      const UA = window.UnfoldiaAccountV2;
      this.ua.err = "";
      this.ua.note = "";
      this.ua.needsVerifyEmail = "";
      this.ua.step = "form";
      this.ua.code = "";
      this.ua.tab = tab || (this.ua.loginCodeOn ? "code" : "pw");
      this.ua.open = true;
      if (UA && UA.isGoogleUnavailable()) {
        this.ua.googleState = "off";
      } else {
        this.ua.googleState = "wait";
        this.$nextTick && this.$nextTick(() => this.uaMountGoogle());
      }
    },
    closeUaModal() {
      this.ua.open = false;
      this.ua.err = "";
      this.ua.note = "";
    },
    uaMountGoogle() {
      const UA = window.UnfoldiaAccountV2;
      const el = document.getElementById("ua-google-slot");
      if (!UA || !el) return;
      UA.mountGoogleButton(el, {
        lang: this.lang,
        onReady: () => { this.ua.googleState = "ready"; },
        onUnavailable: () => { this.ua.googleState = "off"; },
        onSuccess: (me) => {
          this.ua.user = (me && me.user) || null;
          this.ua.quota = (me && me.quota) || null;
          this.closeUaModal();
        },
        onError: (err) => { this.ua.err = String((err && err.message) || err); },
      });
    },
    uaStartCooldown() {
      if (this.ua._tm) clearInterval(this.ua._tm);
      this.ua.cooldown = 30;
      this.ua._tm = setInterval(() => {
        if (this.ua.cooldown > 0) this.ua.cooldown -= 1;
        else { clearInterval(this.ua._tm); this.ua._tm = null; }
      }, 1000);
    },
    async uaSendCode() {
      const UA = window.UnfoldiaAccountV2;
      if (!UA || this.ua.busy) return;
      this.ua.busy = true; this.ua.err = ""; this.ua.note = "";
      try {
        const res = await UA.requestCode(this.ua.ident, this.lang);
        this.ua.challenge = res.challenge;
        this.ua.sentTo = res.sentTo || this.ua.ident;
        this.ua.via = "passwordless";
        this.ua.step = "otp";
        this.ua.code = "";
        this.uaStartCooldown();
      } catch (e) {
        if (e && e.code === "mail_off") {
          this.ua.loginCodeOn = false;
          this.ua.tab = "pw";
        }
        this.ua.err = String((e && e.message) || e);
      } finally { this.ua.busy = false; }
    },
    async uaResendCode() {
      const UA = window.UnfoldiaAccountV2;
      if (!UA || this.ua.busy || this.ua.cooldown > 0) return;
      this.ua.busy = true; this.ua.err = ""; this.ua.note = "";
      try {
        const res = await UA.resendCode(this.ua.challenge, this.lang);
        this.ua.challenge = res.challenge;
        if (res.sentTo) this.ua.sentTo = res.sentTo;
        this.ua.code = "";
        this.uaStartCooldown();
        this.ua.note = this.vt("ua_send_code");
      } catch (e) {
        this.ua.err = String((e && e.message) || e);
      } finally { this.ua.busy = false; }
    },
    async uaVerifyCode() {
      const UA = window.UnfoldiaAccountV2;
      if (!UA || this.ua.busy) return;
      const code = String(this.ua.code || "").replace(/\D/g, "");
      if (code.length !== 6) return;
      this.ua.busy = true; this.ua.err = ""; this.ua.note = "";
      try {
        const me = await UA.verifyCode(this.ua.challenge, code, this.ua.remember);
        this.ua.user = (me && me.user) || null;
        this.ua.quota = (me && me.quota) || null;
        this.closeUaModal();
      } catch (e) {
        this.ua.code = "";
        this.ua.err = String((e && e.message) || e);
      } finally { this.ua.busy = false; }
    },
    async uaSubmitPassword() {
      const UA = window.UnfoldiaAccountV2;
      if (!UA || this.ua.busy) return;
      this.ua.busy = true; this.ua.err = ""; this.ua.note = ""; this.ua.needsVerifyEmail = "";
      try {
        if (this.ua.tab === "reg") {
          const out = await UA.registerAccount({
            email: this.ua.email,
            handle: this.ua.handle,
            password: this.ua.password,
            lang: this.lang,
          });
          if (out.pending) {
            this.ua.needsVerifyEmail = out.email || this.ua.email;
            this.ua.note = this.vt("ua_verify_sent");
          } else if (out.me) {
            this.ua.user = out.me.user || null;
            this.ua.quota = out.me.quota || null;
            this.closeUaModal();
          }
        } else {
          const out = await UA.loginPassword(this.ua.ident, this.ua.password, this.lang);
          if (out.needCode) {
            this.ua.challenge = out.challenge;
            this.ua.sentTo = out.sentTo || this.ua.ident;
            this.ua.via = "login";
            this.ua.step = "otp";
            this.ua.code = "";
            this.uaStartCooldown();
          } else if (out.me) {
            this.ua.user = out.me.user || null;
            this.ua.quota = out.me.quota || null;
            this.closeUaModal();
          }
        }
      } catch (e) {
        if (e && e.code === "need_verify") {
          this.ua.needsVerifyEmail = e.email || this.ua.ident || this.ua.email;
          this.ua.note = this.vt("ua_verify_sent");
        } else {
          this.ua.err = String((e && e.message) || e);
        }
      } finally { this.ua.busy = false; }
    },
    async uaResetPassword() {
      const UA = window.UnfoldiaAccountV2;
      if (!UA || this.ua.busy || !this.ua.ident.trim()) return;
      this.ua.busy = true; this.ua.err = ""; this.ua.note = "";
      try {
        await UA.resetPassword(this.ua.ident, this.lang);
        this.ua.note = this.vt("ua_forgot_sent");
      } catch (e) {
        this.ua.err = String((e && e.message) || e);
      } finally { this.ua.busy = false; }
    },
    async uaResendVerify() {
      const UA = window.UnfoldiaAccountV2;
      if (!UA || !this.ua.needsVerifyEmail || this.ua.busy) return;
      this.ua.busy = true; this.ua.err = "";
      try {
        await UA.resendVerify(this.ua.needsVerifyEmail, this.lang);
        this.ua.note = this.vt("ua_verify_sent");
      } catch (e) {
        this.ua.err = String((e && e.message) || e);
      } finally { this.ua.busy = false; }
    },
    async uaSignOut() {
      const UA = window.UnfoldiaAccountV2;
      if (UA) await UA.signOut();
      this.ua.user = null;
      this.ua.quota = null;
    },
  };
}
