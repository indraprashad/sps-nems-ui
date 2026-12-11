const PileDots = ({ sections, activeIndex, onSelect }) => (
  <div
    style={{
      position: 'fixed', left: '24px', top: '50%', transform: 'translateY(-50%)',
      zIndex: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px',
    }}
  >
    {sections.map(({ id, label }, index) => {
      const isActive = index === activeIndex;
      return (
        <button
          key={id}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={`Go to ${label}`}
          aria-current={isActive}
          title={label}
          style={{
            width: isActive ? '12px' : '9px',
            height: isActive ? '12px' : '9px',
            borderRadius: '50%',
            border: '2px solid #1A6B58',
            backgroundColor: isActive ? '#1A6B58' : 'transparent',
            padding: 0,
            cursor: 'pointer',
            transition: 'all 0.25s',
          }}
        />
      );
    })}
  </div>
);

export default PileDots;
