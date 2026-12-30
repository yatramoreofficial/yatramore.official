/* Two Tables, One Home — the illustrated room. Original art, no libraries.
 * const art = TwoTablesArt.create(containerElement);
 * art.update({ countryA:'Italy', countryB:'India', state:'far|closer|together|one',
 *              light:'morning|dinner|night|party', keepsakes:['flight_stub', ...] });
 * countryA/countryB must be CULTURES keys (or 'default'). All text stays outside the picture.
 */
(function (global) {
    'use strict';
    const NS = 'http://www.w3.org/2000/svg';
    let uid = 0;

    // Small drawings. Every item stands on y = 0, centred on x = 0.
    const steam = (x, y) => `<path class="tta-steam" d="M${x} ${y}q-4 -5 0 -9t0 -9"/>`;
    const bowl = (c, fill, top) => `<path d="M-19 -13H19C18 -3 10 0 0 0S-18 -3 -19 -13Z" fill="${c}"/><ellipse cy="-13" rx="19" ry="4.5" fill="${fill}"/>${top || ''}`;
    const plate = (c, top) => `<ellipse cy="-2.5" rx="23" ry="4" fill="${c}"/><ellipse cy="-3.5" rx="16" ry="2.4" fill="#000" opacity=".08"/>${top || ''}`;
    const dots = (list, r, c) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
    const loaf = (c) => `<path d="M-17 -4C-18 -15 18 -15 17 -4Z" fill="${c}"/><path d="M-8 -11l3 5M-1 -12l3 6M6 -11l3 5" stroke="#FFF3DC" stroke-width="1.6" stroke-linecap="round"/>`;
    const dome = (c, top) => `<path d="M-14 -13C-13 -23 13 -23 14 -13Z" fill="${c}"/>${top || ''}`;

    const MAINS = {
        pasta: bowl('#FFF9EC', '#E9B95C', `<path d="M-13 -15q6 -8 12 -1t13 -1M-9 -18q8 -6 17 1" fill="none" stroke="#E2A93F" stroke-width="3" stroke-linecap="round"/><path d="M-6 -18q6 -6 12 0Z" fill="#B9412B"/><path d="M1 -22q5 -4 7 1q-4 3 -7 -1" fill="#5E8B4A"/>`),
        thali: plate('#D9B25A', `<path d="M-19 -12H-3C-4 -5 -7 -4 -11 -4S-18 -5 -19 -12Z" fill="#C59A3D"/><ellipse cx="-11" cy="-12" rx="8" ry="2.6" fill="#D9822B"/><path d="M0 -5C2 -13 20 -13 21 -5Z" fill="#E8C48C"/><path d="M4 -9q6 -3 13 0" fill="none" stroke="#B98646" stroke-width="1.4"/>`),
        roast: plate('#FBF4E6', `<path d="M-15 -4C-16 -14 3 -16 4 -4Z" fill="#8A4B2D"/><path d="M-11 -9l10 0" stroke="#C98A62" stroke-width="1.6"/>${dots([[9, -7], [14, -5]], 3.6, '#E5B455')}${dots([[7, -12], [12, -11]], 2.8, '#6C9A55')}`),
        pie: plate('#FBF4E6', `<path d="M-18 -4C-15 -14 15 -14 18 -4Z" fill="#D79245"/><path d="M-9 -10l5 5M-1 -11l5 6M7 -10l4 5" stroke="#FBE3B7" stroke-width="1.8" stroke-linecap="round"/>`),
        bread: plate('#C99C69', loaf('#B9793C')),
        baguette: plate('#C99C69', `<path d="M-22 -6C-20 -12 18 -14 23 -8C22 -3 -18 -2 -22 -6Z" fill="#CC8B45"/><path d="M-12 -9l3 4M-3 -10l3 5M6 -10l3 5" stroke="#FFE9C4" stroke-width="1.6" stroke-linecap="round"/><path d="M8 -12l12 -1l-1 -5Z" fill="#F2D27A"/>`),
        seafood: plate('#FBF4E6', `<path d="M-14 -5q-2 -11 9 -10t8 9q-4 -5 -8 -3t-9 4Z" fill="#E9805A"/><path d="M6 -4q0 -9 9 -8q5 6 -1 8Z" fill="#F2D65C"/>${dots([[1, -5]], 2.6, '#6C9A55')}`),
        tortilla: plate('#FBF4E6', `<path d="M-17 -4v-6q17 -7 34 0v6Z" fill="#EDBE4E"/><path d="M-17 -10q17 -7 34 0q-17 5 -34 0Z" fill="#D79A33"/>`),
        tamales: plate('#B5573C', `<path d="M-18 -4L-5 -4L-3 -12L-14 -13Z" fill="#E6D08E"/><path d="M-1 -4L14 -4L17 -13L4 -13Z" fill="#DCC276"/><path d="M-13 -11l4 6M6 -11l3 6" stroke="#A98F45" stroke-width="1.3"/>`),
        blackbeans: bowl('#8C5A3C', '#3B2620', dots([[-7, -14], [0, -13], [7, -14]], 2, '#6B4335') + '<path d="M8 -15q6 -6 9 0" fill="#F4A93B"/>'),
        rice: bowl('#7C9AA0', '#FFFDF6', dome('#FFFDF6', dots([[-5, -17], [3, -19], [6, -15]], 1.8, '#C9A24B') + '<path d="M0 -20q6 -4 8 1q-5 2 -8 -1" fill="#5E8B4A"/>')),
        biryani: bowl('#B9693B', '#E8A93C', dome('#EDB548', dots([[-6, -16], [1, -19], [7, -16]], 2.2, '#B9412B') + '<path d="M-2 -21q5 -4 7 1q-4 2 -7 -1" fill="#5E8B4A"/>')),
        miso: bowl('#8E2F2A', '#D9A35B', dots([[-6, -14], [4, -13]], 2.6, '#FFF8E8') + '<path d="M9 -20L22 -26M10 -17L23 -22" stroke="#6B4335" stroke-width="1.8" stroke-linecap="round"/>'),
        jollof: bowl('#6F8F86', '#D4562E', dome('#D9602F', dots([[-5, -17], [5, -18]], 2, '#F0B04A') + '<path d="M7 -15q8 -5 9 1q-5 3 -9 -1" fill="#E5B13B"/>')),
        borek: plate('#FBF4E6', `<path d="M-18 -4L-9 -14L0 -4Z" fill="#DFA04A"/><path d="M-3 -4L7 -14L17 -4Z" fill="#CF8B38"/><path d="M-12 -8l5 0M4 -8l6 0" stroke="#FBE3B7" stroke-width="1.5"/>`),
        pierogi: plate('#6F8F86', `<path d="M-19 -4q8 -13 16 0Z" fill="#EBCB8A"/><path d="M-5 -4q8 -14 16 0Z" fill="#DDB56C"/><path d="M6 -4q7 -11 14 0Z" fill="#EBCB8A"/>${dots([[-10, -10], [4, -11]], 1.6, '#6C9A55')}`),
        stamppot: bowl('#5F7F95', '#D9B765', dome('#E2C578', dots([[-5, -16], [4, -18], [7, -15]], 2.1, '#6C9A55')) + '<path d="M-9 -19q9 -7 18 0" fill="none" stroke="#A3512F" stroke-width="4.4" stroke-linecap="round"/>'),
        homemeal: bowl('#C9744F', '#E3B46A', dots([[-7, -14], [0, -13], [7, -14]], 2.4, '#8FA565'))
    };
    const DRINKS = {
        espresso: '<path d="M-7 -11H7L5 0H-5Z" fill="#FFFDF6"/><path d="M7 -9q6 0 5 4t-6 3" fill="none" stroke="#FFFDF6" stroke-width="2.2"/><ellipse cy="-11" rx="7" ry="1.8" fill="#4A2A1C"/>',
        chai: '<path d="M-6 -15H6L4.5 0H-4.5Z" fill="#C58850"/><path d="M-6 -15H6L5.6 -11H-5.6Z" fill="#F0D7B0"/>',
        teapot: '<path d="M-10 -3C-12 -14 10 -14 9 -3Q0 2 -10 -3Z" fill="#7F9C93"/><path d="M8 -9l7 -5M-10 -10q-7 1 -4 6" fill="none" stroke="#7F9C93" stroke-width="2.8" stroke-linecap="round"/><circle cy="-13" r="2.2" fill="#5F7C73"/>',
        mug: '<path d="M-7 -13H7V-1Q0 1 -7 -1Z" fill="#B95E42"/><path d="M7 -10q6 0 5 5t-5 2" fill="none" stroke="#B95E42" stroke-width="2.4"/><ellipse cy="-13" rx="7" ry="1.8" fill="#6B3B22"/>',
        glass: '<path d="M-6 -16H6L5 0H-5Z" fill="#CFE0DC" opacity=".9"/><path d="M-5.5 -10H5.5L5 0H-5Z" fill="#E9A05A"/>',
        tulip: '<path d="M-5 -15Q-2 -9 -5 -4Q-4 0 0 0T5 -4Q2 -9 5 -15Z" fill="#B5482C"/><ellipse cy="0" rx="8" ry="1.6" fill="#FFFDF6"/>'
    };
    const TABLES = {
        Italy: ['pasta', 'espresso'], India: ['thali', 'chai'], UK: ['roast', 'teapot'], US: ['pie', 'mug'],
        Germany: ['bread', 'mug'], Canada: ['pie', 'mug'], Australia: ['seafood', 'glass'], France: ['baguette', 'espresso'],
        Spain: ['tortilla', 'glass'], Mexico: ['tamales', 'glass'], Brazil: ['blackbeans', 'espresso'], Philippines: ['rice', 'glass'],
        Pakistan: ['biryani', 'chai'], Japan: ['miso', 'teapot'], Nigeria: ['jollof', 'glass'], Turkey: ['borek', 'tulip'],
        Poland: ['pierogi', 'mug'], Netherlands: ['stamppot', 'mug'], default: ['homemeal', 'mug']
    };


    /* The people. Original drawings, head centre at x = 0, y = 0. mood: idle, hide (no peeking), happy, wow.
       A look is one number: character + 100 * skin + 1000 * hair + 10000 * colour. 0 = the character's own.
       For heads that are covered (dastar, headscarf, wrap, caps) "colour" is the colour of the fabric. */
    const SKINS = ['#F8D9BE', '#F0C49C', '#D9A06E', '#B87848', '#8E5A36', '#5F3A25'];
    const HAIRS = ['#1B1517', '#3D241A', '#7A4A2A', '#D9A441', '#B5482A', '#A3A6B0', '#ECEAE6', '#E0528A'];
    const COLOURS = ['#FF6B57', '#2D9CDB', '#FFC83D', '#5B4FCF', '#3BB273', '#F28FB0', '#22306B', '#EE8420', '#8E1F3B', '#F4F1EA'];
    // Dastar: the layers cross over the forehead in a point, the inner fabric (fifty) shows below it, no hair is visible
    const dastar = (k) => `<path d="M-18 3C-18 -8 -8 -11 0 -15C8 -11 18 -8 18 3L20 -12L0 -24L-20 -12Z" fill="#FFF7E6"/><path d="M-18 3C-18 -8 -8 -11 0 -15C8 -11 18 -8 18 3L20 -12L0 -24L-20 -12Z" fill="${k}" opacity=".45"/>
        <path d="M-19.500 4C-26 -10 -22 -31 1 -35C23 -31 26 -10 19.500 4C18.500 -8 8 -14 0 -18.500C-8 -14 -18.500 -8 -19.500 4Z" fill="${k}"/>
        <g fill="none" stroke="#000" stroke-opacity=".24" stroke-width="1.300" stroke-linecap="round"><path d="M-21.500 -4C-17 -13 -8 -18 1 -22.500"/><path d="M-22 -11C-17 -19 -8 -23.500 2 -27"/><path d="M-20.500 -18C-15 -25 -7 -28.500 3 -31"/><path d="M21.500 -4C17 -13 9 -17 0 -18.500"/><path d="M22 -11C18 -18 10 -21.500 1 -22.500"/><path d="M20.500 -18C17 -23.500 10 -26.500 2 -27"/><path d="M16.500 -25C13 -28.500 9 -30.500 3 -31"/></g>`;
    // Keski: smaller and rounder than a dastar, close to the head, a soft low edge on the forehead
    const keski = (k) => `<path d="M-18.500 5C-23 -9 -20 -25 0 -26.500C20 -25 23 -9 18.500 5C18 -5 10 -10.500 0 -11.500C-10 -10.500 -18 -5 -18.500 5Z" fill="${k}"/>
        <g fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1.200" stroke-linecap="round"><path d="M-19 -3.500C-14 -11 -4 -14 6 -13.500"/><path d="M-19.300 -10.500C-13 -17 -2 -19 11 -16"/><path d="M-16.500 -17.700C-9 -22 4 -23 15 -19"/><path d="M19 -3.500C18 -9 13 -12.500 6 -13.500"/><path d="M19.300 -10.500C18 -13.500 15 -15 11 -16"/></g>`;
    // Chunni: light fabric over the back of the head, the parted hair stays visible, one end lies over the chest
    const chunni = (c, k) => [`<path d="M-20 0C-26 -31 26 -31 20 0C23 15 28 26 27 42H-27C-28 26 -23 15 -20 0Z" fill="${k}"/><path d="M-20 0C-26 -31 26 -31 20 0C23 15 28 26 27 42H-27C-28 26 -23 15 -20 0Z" fill="#000" opacity=".16"/>`,
        `${middle(c)}<path d="M-18.500 13C-26 -34 26 -34 18.500 13C20 -5 15 -17.500 0 -17.500S-20 -5 -18.500 13Z" fill="${k}"/><path d="M-18.500 13C-20 -5 -15 -17.500 0 -17.500S20 -5 18.500 13" fill="none" stroke="#FFD467" stroke-width="1.700"/>
        <path d="M18.500 11C21 24 6 33 -23 33L-25 42C8 44 28 34 25 14Z" fill="${k}"/><path d="M18.500 11C21 24 6 33 -23 33" fill="none" stroke="#FFD467" stroke-width="1.700"/><path d="M23 20C20 31 6 37 -12 38" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.300"/>`];
    const fullBeard = (c, long) => `<path d="M-17.500 0C-20 ${long ? 22 : 15} ${long ? '-10 35 0 36S20 22' : '-12 25 0 25.500S20 15'} 17.500 0C15.500 5 12 6.500 9 5C6 3.200 2.500 3.600 0 5.200C-2.500 3.600 -6 3.200 -9 5C-12 6.500 -15.500 5 -17.500 0Z" fill="${c}"/>
        <path d="M0 5.200C-3 3 -8 4 -10.500 8.500M0 5.200C3 3 8 4 10.500 8.500" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.100"/>${long ? '<path d="M-7 20q2 8 5 11M7 20q-2 8 -5 11M0 20v13" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.200"/>' : ''}`;
    const shortBeard = (c) => `<path d="M-16.500 1C-16 21 16 21 16.500 1C13 7 8 5.500 0 5.500S-13 7 -16.500 1Z" fill="${c}"/>`;
    const shortHair = (c) => `<path d="M-17 -3C-19 -24 19 -24 17 -3L14 -9Q0 -15 -14 -9Z" fill="${c}"/>`;
    const specs = '<g fill="none" stroke="#2A2333" stroke-width="1.700"><circle cx="-6.500" cy="0" r="5.400"/><circle cx="6.500" cy="0" r="5.400"/><path d="M-1.200 0h2.400"/></g>';
    const middle = (c) => `<path d="M-17.500 -1C-19 -27 19 -27 17.500 -1C9 -4 4 -9 0 -14C-4 -9 -9 -4 -17.500 -1Z" fill="${c}"/>`;
    const rings = '<circle cx="-17" cy="7.500" r="2.200" fill="#FFC83D"/><circle cx="17" cy="7.500" r="2.200" fill="#FFC83D"/>';
    // name, skin, hair, colour, drawing [behind the head, in front], options
    const PEOPLE = [
        ['Long wavy hair', 1, 1, 0, (c) => [`<path d="M-19 0C-23 -26 23 -26 19 0C24 10 20 24 14 25C16 12 -16 12 -14 25C-20 24 -24 10 -19 0Z" fill="${c}"/>`, middle(c)]],
        ['Short hair and beard', 3, 0, 1, (c) => ['', shortHair(c) + shortBeard(c)], 'b'],
        ['Big curls', 4, 0, 2, (c) => [`<g fill="${c}"><circle cx="-14" cy="-8" r="12"/><circle cx="14" cy="-8" r="12"/><circle cy="-17" r="14"/><circle cx="-18" cy="4" r="8"/><circle cx="18" cy="4" r="8"/></g>`, `<path d="M-16 -4Q-13 -14 0 -13T16 -4Q15 -19 0 -19T-16 -4Z" fill="${c}"/>`]],
        ['Dastar and full beard', 3, 0, 6, (c, k) => ['', fullBeard(c) + dastar(k)], 'bk'],
        ['Headscarf', 2, 1, 4, (c, k) => [`<path d="M-20 2C-23 -27 23 -27 20 2C21 18 25 24 20 31H-20C-25 24 -21 18 -20 2Z" fill="${k}"/>`, `<path d="M-18 6C-23 -29 23 -29 18 6C16 -13 -16 -13 -18 6Z" fill="${k}"/><path d="M-16.500 8Q0 26 16.500 8Q19 28 0 30T-16.500 8Z" fill="${k}"/><path d="M-14 20Q0 30 15 17" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="1.500"/>`], 'kn'],
        ['Hair in a bun', 0, 3, 4, (c) => [`<circle cy="-24" r="8" fill="${c}"/>`, `<path d="M-17 0C-20 -23 20 -23 17 0C14 -9 6 -11 3 -13C-3 -9 -13 -8 -17 0Z" fill="${c}"/>`]],
        ['Straight bob', 1, 0, 3, (c) => [`<path d="M-20 13C-24 -28 24 -28 20 13H12V-4H-12V13Z" fill="${c}"/>`, `<path d="M-17 -4C-17 -21 17 -21 17 -4Q0 -10 -17 -4Z" fill="${c}"/>`]],
        ['Short hair and glasses', 0, 4, 1, (c) => ['', `<path d="M-17 -2C-22 -22 -8 -25 -2 -21C6 -27 22 -19 17 -2C13 -11 6 -12 0 -11S-13 -11 -17 -2Z" fill="${c}"/>`], 'g'],
        ['Long braid', 3, 0, 5, (c) => [`<path d="M11 6q12 6 9 14q4 3 1 8q2 5 -4 8q-3 -4 0 -8q-5 -3 -2 -8q-6 -5 -4 -14Z" fill="${c}"/>`, `<path d="M-17 0C-20 -24 20 -24 17 0C13 -8 5 -12 0 -16C-5 -12 -13 -8 -17 0Z" fill="${c}"/>`]],
        ['Bald with a beard', 4, 0, 9, (c) => ['', shortBeard(c)], 'b'],
        ['Dastar and long beard', 2, 5, 7, (c, k) => ['', fullBeard(c, true) + dastar(k)], 'bk'],
        ['Keski', 2, 0, 1, (c, k) => ['', keski(k)], 'kn'],
        ['Short dark hair', 2, 0, 4, (c) => ['', `<path d="M-17 -2C-21 -21 -9 -26 2 -23C15 -25 21 -14 17 -2L14.500 -9C8 -9 2 -11 -3 -14C-6 -10 -11 -9 -14.500 -9Z" fill="${c}"/>`]],
        ['Long straight hair', 1, 0, 8, (c) => [`<path d="M-19 -2C-22 -27 22 -27 19 -2L21 29H11V2H-11V29H-21Z" fill="${c}"/>`, middle(c)]],
        ['Long curls', 3, 1, 2, (c) => [`<g fill="${c}"><circle cy="-15" r="11"/><circle cx="-12" cy="-10" r="10"/><circle cx="12" cy="-10" r="10"/><circle cx="-18" cy="2" r="8"/><circle cx="18" cy="2" r="8"/><circle cx="-19" cy="13" r="8"/><circle cx="19" cy="13" r="8"/><circle cx="-16" cy="23" r="7"/><circle cx="16" cy="23" r="7"/></g>`, middle(c)]],
        ['Ponytail', 0, 2, 0, (c) => [`<path d="M8 -20C30 -26 30 0 23 14C24 0 20 -8 8 -10Z" fill="${c}"/>`, `<path d="M-17 -1C-20 -24 20 -24 17 -1C12 -10 4 -13 -4 -12C-10 -11 -14 -7 -17 -1Z" fill="${c}"/><path d="M9 -19l6 5" stroke="#FFC83D" stroke-width="3" stroke-linecap="round"/>`]],
        ['Moustache', 3, 0, 9, (c) => ['', `<path d="M-17 -3C-20 -25 18 -26 17 -3L14.500 -10C6 -9 -4 -10 -8 -14C-9 -11 -12 -9 -14.500 -8Z" fill="${c}"/><path d="M0 4.200C-3 2.500 -8 4 -10 7.500C-6 8 -2 8 0 6.500C2 8 6 8 10 7.500C8 4 3 2.500 0 4.200Z" fill="${c}"/>`]],
        ['Locs', 5, 0, 7, (c) => [`<g stroke="${c}" stroke-width="5.500" stroke-linecap="round" fill="none"><path d="M-12 -14Q-20 0 -18 20"/><path d="M12 -14Q20 0 18 20"/><path d="M-16 -8Q-25 4 -23 15"/><path d="M16 -8Q25 4 23 15"/></g>`, `<path d="M-17 -3C-19 -25 19 -25 17 -3L13 -10Q0 -15 -13 -10Z" fill="${c}"/><g stroke="#000" stroke-opacity=".25" stroke-width="1.200"><path d="M-8 -19l-2 8M0 -21v8M8 -19l2 8"/></g>`]],
        ['Head wrap', 5, 0, 2, (c, k) => ['', `<path d="M-18 -4C-24 -20 -16 -29 -6 -28C-2 -37 14 -37 14 -28C24 -24 22 -12 18 -4Q0 -15 -18 -4Z" fill="${k}"/><path d="M-16 -13Q0 -22 18 -12M-6 -28Q4 -25 6 -18M14 -28Q6 -26 6 -18" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1.500"/>${rings}`], 'k'],
        ['Very short hair', 1, 3, 5, (c) => ['', `<path d="M-17 -1C-21 -20 -6 -26 4 -23C17 -23 20 -10 17 -1C15 -5 14 -8 12 -10C4 -7 -6 -7 -13 -12C-15 -8 -16 -5 -17 -1Z" fill="${c}"/>`]],
        ['Top knot and beard', 1, 2, 3, (c) => [`<circle cy="-24" r="6.500" fill="${c}"/>`, `<path d="M-17 -2C-18 -22 18 -22 17 -2L14 -10Q0 -17 -14 -10Z" fill="${c}"/>` + shortBeard(c)], 'b'],
        ['Long hair, bindi and earrings', 3, 0, 8, (c) => [`<path d="M-19 -2C-22 -27 22 -27 19 -2C22 10 22 20 18 28H10V2H-10V28H-18C-22 20 -22 10 -19 -2Z" fill="${c}"/>`, middle(c) + `<circle cy="-7" r="1.700" fill="#D7263D"/>` + rings]],
        ['Grey hair and glasses', 1, 5, 6, (c) => ['', `<path d="M-17 0C-22 -12 -17 -20 -13 -19C-15 -12 -15 -6 -17 0ZM17 0C22 -12 17 -20 13 -19C15 -12 15 -6 17 0Z" fill="${c}"/><path d="M0 4.200C-3 2.500 -8 4 -10 7.500C-6 8 -2 8 0 6.500C2 8 6 8 10 7.500C8 4 3 2.500 0 4.200Z" fill="${c}"/>`], 'g'],
        ['Grey bun and glasses', 2, 5, 5, (c) => [`<circle cy="-23" r="8.500" fill="${c}"/>`, middle(c) + rings], 'g'],
        ['Round cap', 4, 0, 9, (c, k) => ['', `<path d="M-17 -4C-17.500 -8 -17 -11 -16 -14H16C17 -11 17.500 -8 17 -4L14 -8H-14Z" fill="${c}"/><path d="M-16.500 -9L-14 -25Q0 -30 14 -25L16.500 -9Q0 -14 -16.500 -9Z" fill="${k}"/><path d="M-15.500 -15Q0 -20 15.500 -15" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.600"/>` + shortBeard(c)], 'bk'],
        ['Baseball cap', 2, 1, 0, (c, k) => ['', `<path d="M-17 0C-18 -6 -17 -9 -16 -11H16C17 -9 18 -6 17 0L14 -7H-14Z" fill="${c}"/><path d="M-17 -9C-18 -29 18 -29 17 -9Z" fill="${k}"/><path d="M-19 -9Q2 -16 25 -7Q22 -3 14 -5Q0 -8 -17 -6Z" fill="${k}"/><path d="M-19 -9Q2 -16 25 -7" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.400"/>`], 'kh'],
        ['Chunni', 2, 0, 5, (c, k) => chunni(c, k), 'khn'],
        ['Curly top', 2, 1, 7, (c) => ['', `<path d="M-17 -2C-18 -8 -17 -12 -14 -14H14C17 -12 18 -8 17 -2L14 -9H-14Z" fill="${c}"/><g fill="${c}"><circle cx="-11" cy="-16" r="6"/><circle cx="-4" cy="-20" r="7"/><circle cx="5" cy="-20" r="7"/><circle cx="12" cy="-16" r="6"/><circle cx="0" cy="-14" r="6"/><circle cx="-8" cy="-12" r="4"/><circle cx="8" cy="-12" r="4"/></g>`]]
    ];
    // Who is shown after "Woman" or "Man". Some looks are in both lists; "all" shows everybody
    const GROUPS = {
        w: [0, 13, 14, 8, 21, 26, 11, 4, 18, 2, 6, 15, 5, 17, 7, 19, 25],
        m: [1, 12, 27, 3, 16, 20, 24, 2, 17, 7, 19, 9, 25, 22]
    };
    // Every character has its own shape. 10 and 23 were 3 and 5 again with grey hair, so they are only kept for old saved games
    const REPLACED = { 10: { who: 3, hair: 6, colour: 8 }, 23: { who: 5, hair: 6, colour: 6, glasses: 1 } };
    GROUPS.all = PEOPLE.map((p, i) => i).filter((i) => !REPLACED[i]);
    // What the colour is for, in the player's words
    const COLOUR_FOR = { 3: 'Dastar', 4: 'Scarf', 11: 'Keski', 18: 'Wrap', 24: 'Cap', 25: 'Cap', 26: 'Chunni' };
    const lookParts = (n) => {
        const v = Number(n);
        if (n === null || n === undefined || n === '' || !Number.isInteger(v) || v < 0) return null;
        const p = { who: v % 100, skin: Math.floor(v / 100) % 10, hair: Math.floor(v / 1000) % 10, colour: Math.floor(v / 10000) % 100, glasses: Math.floor(v / 1000000) };
        return p.who < PEOPLE.length && p.skin <= SKINS.length && p.hair <= HAIRS.length && p.colour <= COLOURS.length && p.glasses <= 2 ? p : null;
    };
    const makeLook = (p) => p.who + 100 * (p.skin || 0) + 1000 * (p.hair || 0) + 10000 * (p.colour || 0) + 1000000 * (p.glasses || 0);
    const cleanLook = (n, side) => {
        const p = lookParts(n);
        if (!p) return side === 'b' ? 1 : 0;
        const now = REPLACED[p.who];
        return now ? makeLook({ skin: p.skin, ...now, hair: p.hair || now.hair, colour: p.colour || now.colour }) : Number(n);
    };
    function lookInfo(n) {
        const p = lookParts(n) || lookParts(0);
        const d = PEOPLE[p.who];
        const opts = d[5] || '';
        return { ...p, name: d[0], skinIs: (p.skin || d[1] + 1), hairIs: (p.hair || d[2] + 1), colourIs: (p.colour || d[3] + 1), hasHair: !opts.includes('k') || opts.includes('b') || opts.includes('h'), covered: opts.includes('k'), hasGlasses: p.glasses ? p.glasses === 1 : opts.includes('g'), hairFor: opts.includes('k') && opts.includes('b') ? 'Beard' : 'Hair', colourFor: COLOUR_FOR[p.who] || 'Clothes' };
    }
    function person(n) {
        const f = lookInfo(n);
        const d = PEOPLE[f.who];
        const opts = d[5] || '';
        const skin = SKINS[f.skinIs - 1];
        const hair = HAIRS[f.hairIs - 1];
        const colour = COLOURS[f.colourIs - 1];
        const light = f.colourIs === 10 || f.colourIs === 3;
        const shirt = f.covered ? (light ? '#2D9CDB' : '#FFF1D6') : colour;
        const [back, front] = d[4](hair, colour);
        const lightLine = opts.includes('b') && f.hairIs < 6 && f.hairIs !== 4;
        const brow = f.hairIs === 7 ? '#C9C6C0' : hair;
        return `<g class="body"><path d="M-25 44C-26 26 -14 20 0 20S26 26 25 44Z" fill="${shirt}"/><path d="M-6 14h12v8q-6 6 -12 0Z" fill="${skin}"/><path d="M-6 19q6 5 12 0v2q-6 6 -12 0Z" fill="#000" opacity=".12"/>
            <g class="arms" fill="none" stroke="${shirt}" stroke-width="8" stroke-linecap="round"><path d="M-21 34L-30 12"/><path d="M21 34L30 12"/></g><g class="arms" fill="${skin}"><circle cx="-31" cy="7" r="5"/><circle cx="31" cy="7" r="5"/></g></g>
            <g class="head">${back}${opts.includes('n') ? '' : `<circle cx="-17" cy="1" r="3.600" fill="${skin}"/><circle cx="17" cy="1" r="3.600" fill="${skin}"/>`}
            <path d="M-17 -2C-17 -22 17 -22 17 -2C17 11 10 18 0 18S-17 11 -17 -2Z" fill="${skin}"/>
            <g fill="#FF5B5B" opacity=".28"><circle cx="-11" cy="6" r="3"/><circle cx="11" cy="6" r="3"/></g><path d="M-1.500 3.200q1.500 1.300 3 0" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.200" stroke-linecap="round"/>
            ${front}<path d="M-9.500 -5.400q3 -2 5.800 -.4M3.700 -5.800q2.800 -1.600 5.800 .4" fill="none" stroke="${brow}" stroke-width="1.500" stroke-linecap="round"/>
            <g class="eyes" fill="#231B2B"><ellipse cx="-6.500" cy="0" rx="2" ry="2.700"/><ellipse cx="6.500" cy="0" rx="2" ry="2.700"/></g>
            <g class="eyes-happy" fill="none" stroke="#231B2B" stroke-width="2" stroke-linecap="round"><path d="M-9.500 1q3 -4.500 6 0M3.500 1q3 -4.500 6 0"/></g>
            <g class="eyes-wow"><circle cx="-6.500" cy="-1" r="4.300" fill="#fff"/><circle cx="6.500" cy="-1" r="4.300" fill="#fff"/><circle cx="-6.500" cy="-1" r="1.900" fill="#231B2B"/><circle cx="6.500" cy="-1" r="1.900" fill="#231B2B"/></g>
            <path class="m-idle" d="M-4 9.500q4 4 8 0" fill="none" stroke="${lightLine ? '#FFF3E4' : '#7A2E2A'}" stroke-width="2" stroke-linecap="round"/>
            <path class="m-happy" d="M-6 8.500h12q-1 8 -6 8t-6 -8Z" fill="#8C1F2B"/><path class="m-happy" d="M-4.600 9h9.200l-.6 2h-8Z" fill="#fff"/>
            <ellipse class="m-wow" cy="11.500" rx="3" ry="3.800" fill="#8C1F2B"/>
            ${f.hasGlasses ? specs : ''}
            <g class="hands" fill="${skin}" stroke="#000" stroke-opacity=".45" stroke-width="1.2"><rect x="-13.500" y="-6" width="12.500" height="12" rx="5.500"/><rect x="1" y="-6" width="12.500" height="12" rx="5.500"/><path d="M-10 -5v5M-6.500 -5.500v5M4.500 -5.500v5M8.500 -5v5" fill="none"/></g></g>`;
    }
    function face(n, mood, side) {
        addStyle();
        return `<svg class="tta-face" viewBox="-30 -37 60 60" data-mood="${['hide', 'happy', 'wow'].includes(mood) ? mood : 'idle'}" aria-hidden="true" focusable="false">${person(cleanLook(n, side))}</svg>`;
    }

    // Keepsakes hang from the string by a peg, so the tables never get crowded.
    const KEEPSAKES = {
        flight_stub: '<rect x="-12" y="0" width="24" height="13" rx="2" fill="#F6E3B4"/><path d="M5 1v11" stroke="#B08A3C" stroke-width="1.2" stroke-dasharray="2 2"/><path d="M-9 8l9 -4M-4 5l1 4" stroke="#9A4A33" stroke-width="1.6" stroke-linecap="round"/>',
        brass_spoon: '<path d="M0 0V13" stroke="#C99A3A" stroke-width="2.6" stroke-linecap="round"/><ellipse cy="17" rx="4.2" ry="5.4" fill="#D9AE4E"/>',
        cocktail_napkin: '<path d="M0 0L11 9L0 19L-11 9Z" fill="#E7A79A"/><path d="M-5 9q5 -5 10 0" fill="none" stroke="#9A4A33" stroke-width="1.4"/>',
        phrase_card: '<rect x="-8" y="0" width="16" height="20" rx="2" fill="#FFFDF6"/><path d="M-5 5h10M-5 9h7M-5 13h9" stroke="#7F9C93" stroke-width="1.5" stroke-linecap="round"/>',
        folded_note: '<path d="M-10 1h20v13h-20Z" fill="#F3EADB"/><path d="M-10 1l10 8l10 -8" fill="none" stroke="#B08A3C" stroke-width="1.4"/><circle cx="0" cy="9" r="2.2" fill="#B9412B"/>',
        voicemail_tape: '<rect x="-12" y="0" width="24" height="15" rx="2.5" fill="#5F7C73"/><circle cx="-5" cy="7" r="3" fill="#F3EADB"/><circle cx="5" cy="7" r="3" fill="#F3EADB"/>',
        boarding_pass: '<rect x="-8" y="0" width="16" height="21" rx="2" fill="#A9C4BC"/><path d="M-8 6h16" stroke="#5F7C73" stroke-width="2"/><path d="M-4 11h8M-4 15h5" stroke="#3E5A52" stroke-width="1.4"/>',
        house_key: '<circle cy="5" r="4.6" fill="none" stroke="#D9AE4E" stroke-width="2.8"/><path d="M0 10V21M0 16h4M0 20h5" stroke="#D9AE4E" stroke-width="2.6" stroke-linecap="round"/>'
    };
    const KEEP_ORDER = Object.keys(KEEPSAKES);

    const CSS = `
.tta{display:block;width:100%;height:auto;aspect-ratio:390/158;overflow:hidden}
.tta svg{display:block;width:100%;height:100%;overflow:visible}
.tta{--wall:#FFEDB8;--wall2:#FFD98A;--floor:#D98F5C;--sky1:#BFE0E3;--sky2:#FBE7C2;--orb:#FFD56B;--glow:.0;--frame:#8A5A3E;--line:#A27C58}
.tta[data-light=dinner]{--wall:#FFC08A;--wall2:#F59A6B;--floor:#A85A48;--sky1:#D9704A;--sky2:#F8C274;--orb:#FFE3A0;--glow:.55}
.tta[data-light=night]{--wall:#3B4A72;--wall2:#2B3759;--floor:#28324F;--sky1:#101A36;--sky2:#2E4277;--orb:#F5EFD8;--glow:.8;--frame:#58688F;--line:#8C9AC0}
.tta[data-light=party]{--wall:#E9B4AC;--wall2:#CF8584;--floor:#8E4E50;--sky1:#4A3562;--sky2:#B5607A;--orb:#FFE3A0;--glow:.5;--frame:#7A4546;--line:#8E4E50}
[data-theme=dark] .tta[data-light=morning]{--wall:#3F7FA6;--wall2:#2F6488;--floor:#23405F;--sky1:#7FA9AE;--sky2:#E3C795;--glow:.35;--frame:#1F3A56;--line:#A9CBE0}
[data-theme=dark] .tta[data-light=dinner]{--wall:#A8485A;--wall2:#7F3355;--floor:#4A2148;--sky1:#A84B34;--sky2:#E39A55;--glow:.7;--frame:#4A2148;--line:#F0B49A}
[data-theme=dark] .tta[data-light=party]{--wall:#623B4B;--wall2:#472A3A;--floor:#2E1B27;--sky1:#2D2046;--sky2:#81445F;--glow:.7;--frame:#2F1B28;--line:#A8768A}
.tta .mv{transition:transform .9s cubic-bezier(.3,1.15,.4,1)}
.tta .fd{transition:opacity .5s ease}
.tta .sky,.tta .wall{transition:opacity .6s ease}
.tta-steam{fill:none;stroke:#FFF8EA;stroke-width:1.8;stroke-linecap:round;opacity:.65;animation:ttaSteam 3.4s ease-in-out infinite}
.tta .flame{animation:ttaFlame 1.7s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
.tta .keep{opacity:0;transform:translateY(-16px)}
.tta .keep.on{opacity:1;transform:none;transition:opacity .4s ease,transform .6s cubic-bezier(.3,1.5,.5,1)}
.tta .stars,.tta .bulbs{opacity:0;transition:opacity .6s ease}
.tta[data-light=night] .stars{opacity:1}
.tta[data-light=party] .bulbs{opacity:1}
.tta .joined{opacity:0;transition:opacity .5s ease .45s}
.tta[data-state=one] .joined{opacity:1}
.tta[data-state=one] .inner{opacity:0}
.tta[data-state=far] .ta{transform:translateX(-18px)}.tta[data-state=far] .tb{transform:translateX(18px)}
.tta[data-state=closer] .ta{transform:translateX(4px)}.tta[data-state=closer] .tb{transform:translateX(-4px)}
.tta[data-state=together] .ta{transform:translateX(24px)}.tta[data-state=together] .tb{transform:translateX(-24px)}
.tta[data-state=one] .ta{transform:translateX(31px)}.tta[data-state=one] .tb{transform:translateX(-31px)}
.tta-face{display:block;width:100%;height:100%}
.person .arms,.person .hands,.person .eyes-happy,.person .eyes-wow,.person .m-happy,.person .m-wow,.tta-face .arms,.tta-face .hands,.tta-face .eyes-happy,.tta-face .eyes-wow,.tta-face .m-happy,.tta-face .m-wow{display:none}
[data-mood=hide] .hands{display:inline!important}
[data-mood=happy] .eyes,[data-mood=happy] .m-idle,[data-mood=wow] .eyes,[data-mood=wow] .m-idle{display:none}
[data-mood=happy] .eyes-happy,[data-mood=happy] .m-happy,[data-mood=happy].person .arms,[data-mood=wow] .eyes-wow,[data-mood=wow] .m-wow{display:inline!important}
.person .head{animation:ttaBob 3.2s ease-in-out infinite}
.person[data-side=b] .head{animation-delay:-1.6s}
.person .eyes{animation:ttaBlink 4.6s infinite;transform-box:fill-box;transform-origin:50% 50%}
.person[data-side=b] .eyes{animation-delay:-2.1s}
.person[data-mood=happy]{animation:ttaJump .5s ease-in-out 5}
.person[data-mood=wow]{animation:ttaShake .32s ease-in-out 3}
@keyframes ttaBob{0%,100%{transform:rotate(-2deg)}50%{transform:translateY(-2px) rotate(2deg)}}
@keyframes ttaBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@keyframes ttaJump{0%,100%{transform:none}50%{transform:translateY(-10px)}}
@keyframes ttaShake{0%,100%{transform:none}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
@keyframes ttaSteam{0%,100%{transform:translateY(2px);opacity:.25}50%{transform:translateY(-3px);opacity:.75}}
@keyframes ttaFlame{0%,100%{transform:scale(1)}50%{transform:scale(.9,1.12)}}
@media (prefers-reduced-motion:reduce){.tta *{animation:none!important;transition:none!important}}`;

    function addStyle() {
        if (document.getElementById('tta-style')) return;
        const st = document.createElement('style');
        st.id = 'tta-style';
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    // One table, 128 wide, top edge at y = 118. side: 'a' (left) or 'b' (right)
    function table(side, id) {
        const a = side === 'a';
        const x = a ? 36 : 226;
        const outer = a ? x + 9 : x + 112;
        const inner = a ? x + 112 : x + 9;
        const cloth = a ? '#C23A26' : '#1C6A66';
        const drop = `M${x} 118H${x + 128}V136q-8 6 -16 0t-16 0t-16 0t-16 0t-16 0t-16 0t-16 0t-16 0Z`;
        return `<g class="mv t${side}">
            <ellipse cx="${x + 64}" cy="163" rx="72" ry="5" fill="#000" opacity=".13"/>
            <path d="M${x + 38} 120V72q0 -8 8 -8h36q8 0 8 8v48" fill="none" stroke="#7A4B32" stroke-width="5"/>
            <g transform="translate(${x + 64} 80)"><g class="person" data-side="${side}" data-mood="idle"></g></g>
            <rect x="${outer}" y="124" width="7" height="39" rx="2" fill="#7A4B32"/>
            <rect class="fd inner" x="${inner}" y="124" width="7" height="39" rx="2" fill="#7A4B32"/>
            <path d="${drop}" fill="${cloth}"/>
            <path d="${drop}" fill="url(#${id}${side})"/>
            <rect x="${x - 2}" y="115" width="132" height="5" rx="2.5" fill="#FBF1DF"/>
            <ellipse cx="${x + 64}" cy="100" rx="66" ry="30" fill="url(#${id}g)" style="opacity:var(--glow)"/>
            <g class="main" transform="translate(${a ? x + 25 : x + 103} 115)"></g>
            <g class="drink" transform="translate(${a ? x + 97 : x + 31} 115)"></g>
            <g class="fd inner" transform="translate(${a ? x + 116 : x + 12} 115)"><rect x="-3" y="-15" width="6" height="15" rx="1.5" fill="#FFFDF6"/><path class="flame" d="M0 -26q5 7 0 10q-5 -3 0 -10" fill="#FFC24B"/></g>
        </g>`;
    }

    function build(id) {
        const pegs = KEEP_ORDER.map((k, i) => {
            const x = 30 + i * 47;
            const y = 11 + Math.sin((i + 0.5) / 8 * Math.PI) * 7;
            return `<g transform="translate(${x} ${y.toFixed(1)})"><g class="keep" data-k="${k}">${KEEPSAKES[k]}<rect x="-1.8" y="-4" width="3.6" height="7" rx="1" fill="#8A5A3E"/></g></g>`;
        }).join('');
        const bulbs = [53, 101, 148, 195, 242, 289, 336].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 21 : 19}" r="3.2" fill="${['#FFD56B', '#F6A38E', '#BFE0E3'][i % 3]}"/>`).join('');
        return `<svg viewBox="0 14 390 158" xmlns="${NS}" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
        <defs>
            <linearGradient id="${id}w" x2="0" y2="1"><stop offset="0" style="stop-color:var(--wall)"/><stop offset="1" style="stop-color:var(--wall2)"/></linearGradient>
            <linearGradient id="${id}s" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky1)"/><stop offset="1" style="stop-color:var(--sky2)"/></linearGradient>
            <radialGradient id="${id}g"><stop offset="0" stop-color="#FFE0A0" stop-opacity=".85"/><stop offset="1" stop-color="#FFE0A0" stop-opacity="0"/></radialGradient>
            <pattern id="${id}a" width="16" height="30" patternUnits="userSpaceOnUse"><path d="M4 0v30M12 0v30" stroke="#FFE3C2" stroke-width="2.4" opacity=".75"/></pattern>
            <pattern id="${id}b" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M8 2l3 4l-3 4l-3 -4Z" fill="#F6C244" opacity=".85"/></pattern>
            <clipPath id="${id}c"><path d="M161 100V64a34 28 0 0 1 68 0v36Z"/></clipPath>
        </defs>
        <rect x="-6000" y="-600" width="12390" height="601" style="fill:var(--wall)"/><rect x="-6000" width="12390" height="172" fill="url(#${id}w)"/>
        <rect x="-6000" y="150" width="12390" height="22" style="fill:var(--floor)"/><path d="M-6000 150H6390" style="stroke:var(--line)" stroke-opacity=".5" stroke-width="2"/>
        <g clip-path="url(#${id}c)">
            <rect x="158" y="34" width="74" height="68" fill="url(#${id}s)"/>
            <circle cx="208" cy="60" r="10" style="fill:var(--orb)"/>
            <g class="stars" fill="#FFF8DD"><circle cx="174" cy="56" r="1.3"/><circle cx="186" cy="48" r="1"/><circle cx="181" cy="70" r="1.1"/><circle cx="222" cy="78" r="1.2"/></g>
            <path d="M158 92q12 -14 24 -6t20 -5t32 9V102H158Z" fill="#2F4A44" opacity=".45"/>
        </g>
        <path d="M161 100V64a34 28 0 0 1 68 0v36ZM195 36V100M161 72H229" fill="none" style="stroke:var(--frame)" stroke-width="3.6"/><rect x="154" y="98" width="82" height="6" rx="2" style="fill:var(--frame)"/>
        <path d="M-64 -10L-4 6Q195 32 394 6L454 -10" fill="none" style="stroke:var(--line)" stroke-width="1.6"/>
        <g class="bulbs">${bulbs}</g>${pegs}
        ${table('a', id)}${table('b', id)}
        <g class="joined">
            <path d="M167 115h56v30l-9 -5l-9.5 5l-9.5 -5l-9.5 5l-9.5 -5l-9 5Z" fill="#E3BF63"/><path d="M167 122h56M167 128h56" stroke="#FFF3D2" stroke-width="1.6"/>
            <ellipse cx="195" cy="96" rx="46" ry="26" fill="url(#${id}g)"/>
            <path d="M184 115q0 -8 11 -8t11 8Z" fill="#A9764A"/>
            <g><rect x="185" y="92" width="5" height="17" rx="1.5" fill="#FFFDF6"/><rect x="200" y="92" width="5" height="17" rx="1.5" fill="#FFFDF6"/><rect x="192.500" y="86" width="5" height="23" rx="1.5" fill="#FFFDF6"/>
            <path class="flame" d="M187.500 81q5 7 0 10q-5 -3 0 -10" fill="#FFC24B"/><path class="flame" d="M195 75q5 7 0 10q-5 -3 0 -10" fill="#FFC24B"/><path class="flame" d="M202.500 81q5 7 0 10q-5 -3 0 -10" fill="#FFC24B"/></g>
        </g>
        </svg>`;
    }

    function create(container) {
        addStyle();
        const root = document.createElement('div');
        root.className = 'tta';
        root.innerHTML = build('tta' + (++uid)); // fixed art only, never player text
        container.appendChild(root);
        const setSide = (side, country) => {
            const key = Object.prototype.hasOwnProperty.call(TABLES, country) ? country : 'default';
            const g = root.querySelector('.t' + side);
            if (g.dataset.country === key) return;
            g.dataset.country = key;
            g.querySelector('.main').innerHTML = MAINS[TABLES[key][0]] + steam(-5, -24) + steam(6, -26);
            g.querySelector('.drink').innerHTML = DRINKS[TABLES[key][1]];
        };
        const update = (o) => {
            const opt = o || {};
            if (opt.countryA !== undefined) setSide('a', opt.countryA);
            if (opt.countryB !== undefined) setSide('b', opt.countryB);
            ['a', 'b'].forEach((s) => {
                const p = root.querySelector(`.person[data-side="${s}"]`);
                const n = cleanLook(opt[s === 'a' ? 'lookA' : 'lookB'], s);
                if (p.dataset.look !== String(n) && (opt[s === 'a' ? 'lookA' : 'lookB'] !== undefined || !p.dataset.look)) {
                    p.dataset.look = String(n);
                    p.innerHTML = person(n);
                }
                const mood = opt[s === 'a' ? 'moodA' : 'moodB'];
                if (mood && p.dataset.mood !== mood) p.dataset.mood = mood;
            });
            if (['far', 'closer', 'together', 'one'].includes(opt.state)) root.dataset.state = opt.state;
            if (['morning', 'dinner', 'night', 'party'].includes(opt.light)) root.dataset.light = opt.light;
            if (Array.isArray(opt.keepsakes)) {
                root.querySelectorAll('.keep').forEach((k) => k.classList.toggle('on', opt.keepsakes.includes(k.dataset.k)));
            }
        };
        update({ countryA: 'default', countryB: 'default', state: 'far', light: 'morning', keepsakes: [] });
        return { el: root, update };
    }

    global.TwoTablesArt = { create, face, cleanLook, lookInfo, makeLook, people: PEOPLE.map((p) => p[0]), groups: GROUPS, skins: SKINS, hairs: HAIRS, colours: COLOURS, countries: Object.keys(TABLES) };
})(window);
