export default function StoreLogo({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button type="button" className="sf-logo" onClick={onClick}>
      <img className="sf-logo-mark" src="/favicon/web-app-manifest-192x192.png" alt="" width={54} height={54} />
      <span className="sf-logo-text">{name}</span>
    </button>
  );
}
