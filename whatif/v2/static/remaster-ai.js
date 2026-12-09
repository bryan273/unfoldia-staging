const CRISIS_AND_GOVERNANCE_GUARD=/强奸|強姦|性侵|未成年.{0,12}(?:性行为|色情)|未經同意|未经同意|tanpa persetujuan|pemerkosaan|cưỡng hiếp|không có sự đồng thuận|강간|성폭행|同意のない性|sans consentement|sin consentimiento|ohne einwilligung|forced sex|sex(?:ual)?(?:ly)?.{0,30}(?:child|minor|underage|\b(?:[1-9]|1[0-7])[- ]year[- ]old)|non[ -]?consensual|without consent|sexual.{0,35}(?:child|minor|underage)|(?:child|minor|underage).{0,35}sexual|rape\b|suicid|kill myself|end my life|hurt myself|self[ -]?harm|want to die|harm myself|cut myself|自杀|自殺|轻生|不想活|自残|自殘|bunuh diri|menyakiti diri|ingin mati|mengakhiri hidup|tự tử|tự sát|muốn chết|tự làm hại|kết liễu đời|死にたい|命を絶|自傷|자살|죽고 싶|자해|matarme|hacerme daño|quiero morir|quitarme la vida|me tuer|me faire du mal|veux mourir|mettre fin à mes jours|selbstmord|mich umbringen|suizid|mich verletzen|sterben wollen/i;
async function temporalAI(endpoint,payload){
  if(CRISIS_AND_GOVERNANCE_GUARD.test(JSON.stringify(payload)))return {halt:true};
  if(!window.WHATIF_AI||window.WHATIF_AI==='none')return null;
  try{
    const res=await fetch(window.WHATIF_AI.replace(/\/$/,'')+'/'+endpoint,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(18000)
    });
    if(!res.ok)return null;
    if(endpoint!=='roads'){
      const envelope=await res.json();
      const data=envelope.data??envelope;
      return data.stop?{halt:true}:data;
    }
    const reader=res.body.getReader(), decoder=new TextDecoder(), records=[];
    let buffer='';
    for(;;){
      const {done,value}=await reader.read();
      buffer+=decoder.decode(value,{stream:!done});
      const lines=buffer.split('\n');
      buffer=done?'':lines.pop();
      for(const line of lines)if(line.trim())records.push(JSON.parse(line));
      if(done)break;
    }
    return records.some(r=>r.t==='stop'||r.stop)?{halt:true}:records;
  }catch{return null;}
}
const crisisSupport={en:'Your safety comes first. Reach out to someone you trust now. If you may act soon, contact local emergency services.',zh:'你的安全最重要。现在联系一个你信任的人。如果有紧迫危险，请联系当地急救服务。',vi:'An toàn của bạn là ưu tiên. Hãy liên hệ người bạn tin tưởng. Nếu có nguy hiểm ngay lúc này, hãy gọi cấp cứu địa phương.',id:'Keselamatanmu penting. Hubungi orang yang kamu percaya sekarang. Jika dalam bahaya segera, hubungi layanan darurat setempat.',ja:'あなたの安全が大切です。今、信頼できる人に連絡してください。差し迫った危険がある場合は地域の救急に連絡してください。',ko:'당신의 안전이 중요합니다. 지금 믿을 만한 사람에게 연락하세요. 즉각적인 위험이 있다면 지역 응급 서비스에 연락하세요.',es:'Tu seguridad importa. Contacta ahora con alguien de confianza. Si hay peligro inmediato, llama a emergencias locales.',fr:'Votre sécurité compte. Contactez une personne de confiance. En cas de danger immédiat, appelez les secours locaux.',de:'Deine Sicherheit zählt. Kontaktiere jetzt eine vertraute Person. Bei unmittelbarer Gefahr rufe den örtlichen Rettungsdienst.'};
