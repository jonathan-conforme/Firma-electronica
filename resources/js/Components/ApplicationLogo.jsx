export default function ApplicationLogo({ className = '', ...props }) {
    return (
        <img
            src="/logotipo.webp"
            alt="RúbricaEC"
            className={`object-contain ${className}`}
            {...props}
        />
    );
}
