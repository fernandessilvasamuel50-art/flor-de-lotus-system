import { Sprout } from '@/components/sprout';
import Link from 'next/link';
import { ArrowUpRight, MapPin, MessageCircle } from 'lucide-react';
export const mapUrl =
  'https://www.google.com/maps/search/?api=1&query=Rua+Mouzinho+de+Albuquerque+Loja+D+8200-356+Albufeira+Portugal';
export function SiteFooter() {
  return (
    <footer id="contactos">
      <div className="wrap">
        <div className="footgrid">
          <div>
            <Link className="wordmark" href="/">
              Sublime Pés
            </Link>
            <p>Podologia e estética em Albufeira</p>
          </div>
          <div>
            <h3>
              <MapPin size={18} /> Como chegar
            </h3>
            <a href={mapUrl} target="_blank" rel="noreferrer">
              Rua Mouzinho de Albuquerque, Loja D<br />
              8200-356 Albufeira, Portugal <ArrowUpRight size={15} />
            </a>
          </div>
          <div>
            <h3>
              <MessageCircle size={18} /> Contactos
            </h3>
            <a href="https://wa.me/351922296253">WhatsApp · +351 922 296 253</a>
            <br />
            <a href="mailto:roselipereiradasilva2411@gmail.com">
              roselipereiradasilva2411@gmail.com
            </a>
          </div>
        </div>
        <div className="bottomline">
          <Sprout />
          <span>
            © {new Date().getFullYear()} Sublime Pés · R &amp; S Systems
          </span>
          <Link href="/agendamento">Marcar atendimento ↗</Link>
        </div>
      </div>
    </footer>
  );
}
