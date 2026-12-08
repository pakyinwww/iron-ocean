import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { setLanguage, SUPPORTED_LANGUAGES, SupportedLanguage } from '../../i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ compact = false }) => {
  const { t, i18n } = useTranslation();
  const currentLang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'zh-Hant';

  return (
    <div
      className="inline-flex shrink-0 items-center rounded border border-[#c5a059]/60 bg-[#0b1726]/90 p-0.5 text-xs shadow-sm"
      title={t('app.switchLanguage')}
      role="group"
      aria-label={t('app.switchLanguage')}
    >
      {!compact && <Globe className="mx-1.5 h-3.5 w-3.5 shrink-0 text-[#d4b26a]" />}
      {SUPPORTED_LANGUAGES.map((lang) => {
        const active = currentLang === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => setLanguage(lang.code)}
            className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
              active
                ? 'bg-[#c5a059] text-[#102136]'
                : 'text-[#c9d6e3] hover:bg-white/10 hover:text-white'
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
};
