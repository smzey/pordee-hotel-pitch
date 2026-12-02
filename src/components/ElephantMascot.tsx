interface ElephantMascotProps {
  level: 1 | 2 | 3;
  happy: boolean;
  lastXp: number | null;
}

export function ElephantMascot({ level, happy, lastXp }: ElephantMascotProps) {
  const showHappySprite = happy || level >= 2;
  const spriteSrc = showHappySprite
    ? '/mascot/nong-pordee-happy.png'
    : '/mascot/nong-pordee-baby.png';

  return (
    <div className="mascot-stage">
      <div className={`mascot-aura ${level >= 2 ? 'is-active' : ''} ${level === 3 ? 'is-max' : ''}`} />

      {lastXp !== null && happy && (
        <div key={lastXp + '-' + Date.now()} className="xp-pop-pill num">
          +{lastXp} XP
        </div>
      )}

      <img
        src={spriteSrc}
        alt={
          showHappySprite
            ? 'น้องพอดีกำลังเคี้ยวกล้วยอย่างมีความสุขพร้อมผ้าคลุมลายล้านนา'
            : 'ลูกช้างน้องพอดีโบกงวงทักทาย'
        }
        className={`mascot-img ${happy ? 'is-bouncing' : ''} level-${level}`}
        draggable={false}
      />

      <div className="mascot-shadow" />
    </div>
  );
}
