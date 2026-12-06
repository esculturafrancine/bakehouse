
// ==========================================
// BAKEHOUSE - JAVASCRIPT APPLICATION
// ==========================================

const $ = id => document.getElementById(id);

const esc = value => String(value ?? '').replace(
    /[&<>"']/g,
    character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character])
);

const money = value => new Intl.NumberFormat(
    'en-PH',
    {
        style: 'currency',
        currency: 'PHP'
    }
).format(value || 0);


// ==========================================
// DATABASE SCHEMAS
// ==========================================

const schemas = {

    products: {
        name: 'text',
        category: 'text',
        price: 'number',
        stock: 'integer',
        description: 'text',
        status: [
            'Available',
            'Inactive'
        ]
    },

    customers: {
        name: 'text',
        email: 'email',
        phone: 'tel',
        address: 'text',
        status: [
            'Active',
            'Inactive'
        ]
    },

    orders: {
        customer_ref: 'customers',
        product_ref: 'products',
        quantity: 'integer',
        order_date: 'date',
        status: [
            'Pending',
            'Preparing',
            'Completed',
            'Cancelled'
        ],
        payment_status: [
            'Unpaid',
            'Paid'
        ]
    }
};


let page = 'overview';

let data = {
    products: [],
    customers: [],
    orders: []
};

let editing = null;
let timer;


const labels = {
    overview: 'Overview',
    products: 'Products',
    customers: 'Customers',
    orders: 'Orders',
    reports: 'Reports'
};


const icons = [
    '◈',
    '🥖',
    '♙',
    '▤',
    '▥'
];


const label = key => key
    .replace(/_ref$/, '')
    .replaceAll('_', ' ')
    .replace(/^./, character => character.toUpperCase());


// ==========================================
// TOAST NOTIFICATIONS
// ==========================================

function toast(message) {

    const notification = $('toast');

    const container = $('modal').open
        ? $('modal')
        : document.body;

    container.append(notification);

    notification.textContent = message;
    notification.style.display = 'block';

    clearTimeout(timer);

    timer = setTimeout(() => {
        notification.style.display = 'none';
    }, 4500);
}


// ==========================================
// API CONNECTION
// ==========================================

async function api(
    path,
    method = 'GET',
    body = null
) {

    const response = await fetch(
        '/api/' + path,
        {
            method,
            cache: 'no-store',

            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },

            ...(body !== null
                ? { body: JSON.stringify(body) }
                : {})
        }
    );

    const raw = await response.text();

    let result;

    try {

        result = JSON.parse(raw);

    } catch {

        throw new Error(
            `Invalid server response (${response.status})`
        );
    }

    if (!response.ok) {

        throw new Error(
            result.error ||
            `Request failed (${response.status})`
        );
    }

    return result;
}


// ==========================================
// LOAD FIRESTORE RECORDS
// ==========================================

async function load() {

    const keys = Object.keys(schemas);

    const results = await Promise.allSettled(
        keys.map(key => api(key))
    );

    const errors = [];

    results.forEach((result, index) => {

        const key = keys[index];

        if (
            result.status === 'fulfilled' &&
            Array.isArray(result.value)
        ) {

            data[key] = result.value;

        } else {

            errors.push(
                key + ': ' +
                (
                    result.reason?.message ||
                    'Invalid response'
                )
            );
        }
    });

    render();

    if (errors.length) {
        toast(errors.join('; '));
    }

    return errors.length === 0;
}


// ==========================================
// NAVIGATION
// ==========================================

function navigate(destination) {

    page = destination;

    render();
}


// ==========================================
// FORMAT RECORD VALUES
// ==========================================

function display(key, value) {

    if (
        key === 'customer_ref' ||
        key === 'product_ref'
    ) {

        const collection = key === 'customer_ref'
            ? 'customers'
            : 'products';

        return data[collection].find(
            item => item.id === value
        )?.name || value;
    }

    if (
        [
            'price',
            'total_amount',
            'unit_price'
        ].includes(key)
    ) {

        return money(value);
    }

    return value;
}


// ==========================================
// GENERATE DATA TABLE
// ==========================================

function table(rows, keys, actions = false) {

    const headings = keys.map(
        key => `<th>${label(key)}</th>`
    ).join('');

    const records = rows.map(record => `

        <tr>

            ${keys.map(key => `

                <td>

                    ${key.includes('status')
                        ? `<span class="tag">
                            ${esc(display(key, record[key]))}
                           </span>`
                        : esc(display(key, record[key]))
                    }

                </td>

            `).join('')}

            ${actions ? `

                <td>

                    ${['View', 'Edit', 'Delete'].map(
                        action => `

                            <button
                                type="button"
                                data-action="${action}"
                                data-id="${esc(record.id)}">

                                ${action}

                            </button>

                        `
                    ).join('')}

                </td>

            ` : ''}

        </tr>

    `).join('');

    return `

        <div class="scroll">

            <table>

                <thead>

                    <tr>

                        ${headings}

                        ${actions ? '<th>Actions</th>' : ''}

                    </tr>

                </thead>

                <tbody>

                    ${records || `

                        <tr>

                            <td colspan="${keys.length + Number(actions)}">

                                No records found.

                            </td>

                        </tr>

                    `}

                </tbody>

            </table>

        </div>

    `;
}


// ==========================================
// RENDER APPLICATION
// ==========================================

function render() {

    $('nav').innerHTML = Object.keys(labels).map(
        (key, index) => `

            <button
                type="button"
                data-page="${key}"
                title="${labels[key]}"
                aria-label="${labels[key]}"
                class="${page === key ? 'active' : ''}">

                ${icons[index]}

                <span>${labels[key]}</span>

            </button>

        `
    ).join('');

    $('crumb').textContent = labels[page];

    const content = $('content');

    // DASHBOARD AND REPORTS

    if (
        page === 'overview' ||
        page === 'reports'
    ) {

        const paidOrders = data.orders.filter(
            order =>
                order.payment_status === 'Paid' &&
                order.status !== 'Cancelled'
        );

        const revenue = paidOrders.reduce(
            (sum, order) =>
                sum + Number(order.total_amount || 0),
            0
        );

        const metrics = [

            [
                'Products',
                data.products.length
            ],

            [
                'Customers',
                data.customers.length
            ],

            [
                'Open orders',
                data.orders.filter(
                    order => [
                        'Pending',
                        'Preparing'
                    ].includes(order.status)
                ).length
            ],

            [
                'Paid revenue',
                money(revenue)
            ]
        ];

        const totals = Object.fromEntries(

            [
                'Pending',
                'Preparing',
                'Completed',
                'Cancelled'
            ].map(status => [

                status,

                data.orders.filter(
                    order => order.status === status
                ).length

            ])
        );

        const sortedOrders = [...data.orders].sort(
            (a, b) => String(b.created_at)
                .localeCompare(String(a.created_at))
        );

        content.innerHTML = `

            <h1>${labels[page]}</h1>

            ${page === 'overview' ? `

                <div class="hero">

                    <div>

                        <h2>Good morning, baker.</h2>

                        <p>
                            Fresh batches, happy customers,
                            better business.
                        </p>

                    </div>

                    <strong>🥐</strong>

                </div>

            ` : `

                <div class="toolbar">

                    <button id="print">
                        Print report
                    </button>

                    <button id="csv">
                        Export CSV
                    </button>

                </div>

            `}

            <div class="metrics">

                ${metrics.map(([name, value]) => `

                    <div class="metric">

                        <span>${name}</span>

                        <b>${value}</b>

                    </div>

                `).join('')}

            </div>

            <div class="panel">

                <h2>Order activity</h2>

                ${Object.entries(totals).map(
                    ([status, value]) => `

                        <div class="barrow">

                            <span>${status}</span>

                            <div class="bar"
                                style="width:${
                                    value /
                                    Math.max(1, data.orders.length)
                                    * 100
                                }%">
                            </div>

                            <b>${value}</b>

                        </div>

                    `
                ).join('')}

            </div>

            <div class="panel">

                <h2>
                    ${page === 'reports'
                        ? 'All orders'
                        : 'Recent orders'}
                </h2>

                ${table(

                    page === 'reports'
                        ? sortedOrders
                        : sortedOrders.slice(0, 5),

                    [
                        'customer_ref',
                        'product_ref',
                        'total_amount',
                        'status',
                        'payment_status'
                    ]

                )}

            </div>

        `;

        if ($('print')) {

            $('print').onclick = () => window.print();
        }

        if ($('csv')) {

            $('csv').onclick = exportCSV;
        }

        return;
    }

    // PRODUCTS, CUSTOMERS AND ORDERS

    content.innerHTML = `

        <h1>${labels[page]}</h1>

        <p>
            Manage your bakery
            ${labels[page].toLowerCase()}.
        </p>

        <div class="toolbar">

            <input
                id="search"
                placeholder="Search records"
                aria-label="Search records">

            <select
                id="filter"
                aria-label="Filter status">

                <option value="">
                    All statuses
                </option>

                ${schemas[page].status.map(
                    status => `<option>${status}</option>`
                ).join('')}

            </select>

            <button
                type="button"
                class="primary"
                id="add">

                ＋ Add record

            </button>

        </div>

        <div class="panel" id="records"></div>

    `;

    $('search').oninput = draw;

    $('filter').onchange = draw;

    $('add').onclick = () => openEditor();

    draw();
}


// ==========================================
// SEARCH AND FILTER
// ==========================================

function draw() {

    const query = $('search').value.toLowerCase();

    const status = $('filter').value;

    const keys = Object.keys(schemas[page]);

    if (page === 'orders') {

        keys.push('total_amount');
    }

    const filtered = data[page].filter(record =>

        (!status || record.status === status) &&

        keys.some(key =>

            String(
                display(key, record[key])
            ).toLowerCase().includes(query)

        )
    );

    $('records').innerHTML = table(
        filtered,
        keys,
        true
    );
}


// ==========================================
// CREATE, VIEW AND EDIT MODAL
// ==========================================

async function openEditor(id, view = false) {

    try {

        editing = id || null;

        const record = id

            ? await api(
                page + '/' + encodeURIComponent(id)
            )

            : {};

        $('modalTitle').textContent =

            (
                view
                    ? 'View'
                    : id
                        ? 'Edit'
                        : 'Add'
            )

            + ' ' + labels[page].toLowerCase();

        $('fields').innerHTML = Object.entries(
            schemas[page]
        ).map(([key, type]) => {

            const value = record[key] ?? (

                type === 'date'

                    ? new Date().toISOString().slice(0, 10)

                    : ''
            );

            const options = Array.isArray(type)

                ? type.map(item => [item, item])

                : data[type]?.map(
                    item => [item.id, item.name]
                );

            if (options) {

                return `

                    <label>

                        ${label(key)}

                        <select
                            name="${key}"
                            required
                            ${view ? 'disabled' : ''}>

                            <option value="">
                                Select
                            </option>

                            ${options.map(([a, b]) => `

                                <option
                                    value="${esc(a)}"
                                    ${a === value ? 'selected' : ''}>

                                    ${esc(b)}

                                </option>

                            `).join('')}

                        </select>

                    </label>

                `;
            }

            return `

                <label>

                    ${label(key)}

                    <input

                        name="${key}"

                        type="${
                            type === 'integer'
                                ? 'number'
                                : type
                        }"

                        value="${esc(value)}"

                        ${type === 'integer' || type === 'number'

                            ? `min="${
                                key === 'stock'
                                    ? 0
                                    : type === 'number'
                                        ? 0.01
                                        : 1
                            }"

                            step="${
                                type === 'number'
                                    ? 0.01
                                    : 1
                            }"`

                            : ''
                        }

                        maxlength="500"

                        required

                        ${view ? 'readonly' : ''}>

                </label>

            `;

        }).join('') +

        (
            page === 'orders'

                ? `<p id="estimate">

                    ${id
                        ? 'Saved total: ' +
                          money(record.total_amount)
                        : 'Select product and quantity for estimate.'
                    }

                   </p>`

                : ''
        );

        $('save').hidden = view;

        $('modal').showModal();

        // AUTOMATIC ORDER PRICE

        if (page === 'orders' && !view) {

            $('fields').oninput = () => {

                const form = new FormData($('editor'));

                const product = data.products.find(
                    item => item.id === form.get('product_ref')
                );

                const price = product

                    ? (
                        record.product_ref === product.id

                            ? record.unit_price ?? product.price

                            : product.price
                    )

                    : 0;

                const quantity = Number(
                    form.get('quantity') || 0
                );

                $('estimate').textContent =

                    'Estimated total: ' +

                    money(price * quantity);
            };

        } else {

            $('fields').oninput = null;
        }

    } catch (error) {

        toast(error.message);
    }
}


// ==========================================
// CREATE AND UPDATE RECORDS
// ==========================================

$('editor').onsubmit = async event => {

    event.preventDefault();

    if (
        $('save').hidden ||
        $('save').disabled
    ) {

        return;
    }

    $('save').disabled = true;

    $('cancel').disabled = true;

    try {

        const endpoint = page + (

            editing

                ? '/' + encodeURIComponent(editing)

                : ''
        );

        const method = editing
            ? 'PUT'
            : 'POST';

        const payload = Object.fromEntries(
            new FormData(event.target)
        );

        await api(
            endpoint,
            method,
            payload
        );

        $('modal').close();

        event.target.reset();

        toast(

            await load()

                ? 'Record saved successfully!'

                : 'Record saved; refresh incomplete.'

        );

    } catch (error) {

        toast(error.message);

    } finally {

        $('save').disabled = false;

        $('cancel').disabled = false;
    }
};


// ==========================================
// MODAL CONTROLS
// ==========================================

$('modal').addEventListener(
    'cancel',
    event => {

        if ($('save').disabled) {

            event.preventDefault();
        }
    }
);


$('cancel').onclick = () => {

    $('modal').close();
};


// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

$('nav').onclick = event => {

    const button = event.target.closest(
        '[data-page]'
    );

    if (button) {

        navigate(button.dataset.page);
    }
};


// ==========================================
// VIEW, EDIT AND DELETE
// ==========================================

$('content').onclick = async event => {

    const button = event.target.closest(
        '[data-action]'
    );

    if (!button) return;

    const { action, id } = button.dataset;

    if (action === 'Delete') {

        if (!confirm(
            'Delete this record permanently?'
        )) {

            return;
        }

        try {

            await api(

                page + '/' + encodeURIComponent(id),

                'DELETE'

            );

            toast(

                await load()

                    ? 'Record deleted successfully!'

                    : 'Record deleted; refresh incomplete.'

            );

        } catch (error) {

            toast(error.message);
        }

    } else {

        openEditor(
            id,
            action === 'View'
        );
    }
};


// ==========================================
// COLLAPSIBLE SIDEBAR
// ==========================================

$('toggle').onclick = () => {

    document.body.classList.toggle(
        'collapsed'
    );
};


// ==========================================
// DARK AND LIGHT MODE
// ==========================================

$('theme').onclick = () => {

    document.body.classList.toggle('dark');

    localStorage.setItem(

        'bake-theme',

        document.body.classList.contains('dark')

            ? 'dark'

            : 'light'
    );
};


if (
    localStorage.getItem('bake-theme') === 'dark'
) {

    document.body.classList.add('dark');
}


// ==========================================
// EXPORT CSV REPORT
// ==========================================

function exportCSV() {

    const keys = [

        'id',
        'customer_ref',
        'product_ref',
        'quantity',
        'unit_price',
        'total_amount',
        'order_date',
        'status',
        'payment_status'

    ];

    const quote = value =>

        '"' +

        String(value ?? '')

            .replace(/^[=+\-@\t\r]/, "'$&")

            .replaceAll('"', '""')

        + '"';

    const rows = data.orders.map(

        record => keys.map(

            key => quote(
                display(key, record[key])
            )

        ).join(',')

    );

    const csv =

        keys.join(',') +

        '\n' +

        rows.join('\n');

    const blob = new Blob(

        [csv],

        { type: 'text/csv' }

    );

    const link = document.createElement('a');

    link.href = URL.createObjectURL(blob);

    link.download = 'bakehouse-orders.csv';

    link.click();

    setTimeout(

        () => URL.revokeObjectURL(link.href),

        1000
    );
}


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

render();

load().catch(
    error => toast(error.message)
);
