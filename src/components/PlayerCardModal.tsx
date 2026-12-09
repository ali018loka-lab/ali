import React from 'react';
import { X, ArrowLeftRight, BadgeDollarSign } from 'lucide-react';
import type { Player } from '../types/game';
import { getPosGroupLabelAr } from '../utils/engine';

interface PlayerCardModalProps {
  player: Player;
  isStarter?: boolean;
  canBuy?: boolean;
  canSell?: boolean;
  onClose: () => void;
  onBuy?: (player: Player) => void;
  onSell?: (player: Player) => void;
  onToggleLineup?: (player: Player) => void;
}

export const PlayerCardModal: React.FC<PlayerCardModalProps> = ({
  player,
  isStarter,
  canBuy,
  canSell,
  onClose,
  onBuy,
  onSell,
  onToggleLineup,
}) => {
  const cardTierClass =
    player.ovr >= 85 ? 'fc-card-elite' : player.ovr >= 75 ? 'fc-card-gold' : 'fc-card-silver';

  const stats = [
    { label: 'السرعة PAC', val: player.pac },
    { label: 'التسديد SHO', val: player.sho },
    { label: 'التمرير PAS', val: player.pas },
    { label: 'المراوغة DRI', val: player.dri },
    { label: 'الدفاع DEF', val: player.def },
    { label: 'البدنية PHY', val: player.phy },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md glass-panel-gold rounded-2xl p-6 relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* EA FC Style Shield Card Header */}
        <div className={`${cardTierClass} rounded-xl p-5 mb-5 flex items-center justify-between gap-4`}>
          <div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-num text-4xl font-bold text-[#F5C451]">{player.ovr}</span>
              <span className="font-display text-base font-bold text-white/90">{player.pos}</span>
            </div>
            <h3 className="text-xl font-extrabold text-white mt-1">{player.name}</h3>
            <p className="text-xs text-slate-300 mt-1">
              {player.nat} · {player.age} سنة · {getPosGroupLabelAr(player.posGroup)}
            </p>
          </div>

          <div className="text-left shrink-0">
            <div className="text-xs text-slate-400">القيمة السوقية</div>
            <div className="font-num text-xl font-bold text-[#F5C451]">
              €{player.valueM.toFixed(1)}M
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 font-num">
              الراتب: €{player.wageK}K/أسبوع
            </div>
          </div>
        </div>

        {/* 6 Core Attributes Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {stats.map((st) => (
            <div key={st.label} className="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-300 font-semibold">{st.label}</span>
                <span className="font-num font-bold text-sm text-[#F5C451]">{st.val}</span>
              </div>
              <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, st.val)}%`,
                    background:
                      st.val >= 82
                        ? 'linear-gradient(90deg, #D4AF37, #FDE68A)'
                        : st.val >= 70
                        ? '#D4AF37'
                        : '#94A3B8',
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {onToggleLineup && (
            <button
              type="button"
              onClick={() => onToggleLineup(player)}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] text-[#090A0F] font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>{isStarter ? 'نقل إلى دكة البدلاء' : 'إشراك في التشكيلة الأساسية'}</span>
            </button>
          )}

          {canBuy && onBuy && (
            <button
              type="button"
              onClick={() => onBuy(player)}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] text-[#090A0F] font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <BadgeDollarSign className="w-4 h-4" />
              <span>التعاقد (€{player.valueM.toFixed(1)}M)</span>
            </button>
          )}

          {canSell && onSell && (
            <button
              type="button"
              onClick={() => onSell(player)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#DC143C]/20 hover:bg-[#DC143C]/35 border border-[#DC143C]/40 text-red-200 font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>بيع اللاعب (+€{(player.valueM * 0.85).toFixed(1)}M)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
