import placeholderCover from '../assets/book-cover-placeholder.svg';

export default function BookCover({ src, alt, className = '' }) {
    return (
        <img
            src={src || placeholderCover}
            alt={alt || 'Book cover'}
            loading="lazy"
            onError={(event) => {
                if (event.currentTarget.src !== placeholderCover) {
                    event.currentTarget.src = placeholderCover;
                }
            }}
            className={className}
        />
    );
}