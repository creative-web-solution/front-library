export type CookieOptions = {
    /** Number of days before expiration. Default: null (session cookie). 0 or less expires the cookie immediately */
    days: number | null;
    /** Default value is true if the location protocol is https. Always true if sameSite is "None" */
    secure: boolean;
    /** Default: null (the cookie is only sent to the current host, not to its subdomains) */
    domain: string | null;
    /** Default: / */
    path: string;
    /** Default: null (the browser default is used, usually Lax) */
    sameSite: "Strict" | "Lax" | "None" | null;
};

export type CookieDeleteOptions = Partial<
    Pick<CookieOptions, "domain" | "path">
>;

function getDefaultOptions(): CookieOptions {
    return {
        days: null,
        secure: window.location.protocol === "https:",
        domain: null,
        path: "/",
        sameSite: null,
    };
}

function safeDecode(value: string): string {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

/**
 * Manage cookie
 *
 * @example
 * ```ts
 * cookie.create( 'cookieName', 'cookieValue' )
 * cookie.read( 'cookieName' ) // null if the cookie doesn't exist
 * cookie.delete( 'cookieName' )
 *
 * // All parameters
 * cookie.create( 'cookieName', 'cookieValue', {
 *  "days": 10,
 *  "secure": true,
 *  "domain": "test.com",
 *  "path": "/myDir",
 *  "sameSite": "Strict"
 *  } );
 *
 * // The domain and path must be the same as the ones used to create the cookie
 * cookie.delete( 'cookieName', {
 *  "domain": "test.com",
 *  "path": "/myDir"
 *  } );
 * ```
 */
class Cookie {
    /**
     * Create a cookie. The name and the value are URI encoded.
     */
    create(
        name: string,
        value: string,
        userOptions?: Partial<CookieOptions>,
    ): this {
        const { days, secure, domain, path, sameSite } = Object.assign(
            getDefaultOptions(),
            userOptions,
        );

        const cookieText: string[] = [];

        cookieText.push(
            `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
        );

        if (days !== null && days !== undefined) {
            const date = new Date();
            date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
            cookieText.push("expires=" + date.toUTCString());
        }

        if (domain) {
            cookieText.push(`domain=${domain}`);
        }

        cookieText.push(`path=${path}`);

        if (sameSite) {
            cookieText.push(`samesite=${sameSite}`);
        }

        if (secure || sameSite === "None") {
            cookieText.push("secure");
        }

        document.cookie = cookieText.join("; ");

        return this;
    }

    /**
     * Read a cookie
     *
     * @returns The decoded value, or null if the cookie doesn't exist
     */
    read(name: string): string | null {
        const cookies = document.cookie ? document.cookie.split(";") : [];

        for (const cookie of cookies) {
            const c = cookie.trim();
            const separatorIndex = c.indexOf("=");

            if (separatorIndex === -1) {
                continue;
            }

            if (safeDecode(c.substring(0, separatorIndex)) === name) {
                return safeDecode(c.substring(separatorIndex + 1));
            }
        }

        return null;
    }

    /**
     * Delete a cookie. The domain and path must be the same as the ones used to create it.
     */
    delete(name: string, userOptions?: CookieDeleteOptions): this {
        this.create(name, "", {
            ...userOptions,
            days: -1,
        });

        return this;
    }
}

const cookie = new Cookie();

export { cookie };
