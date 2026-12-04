# Building Reusable Grafana Dashboards for Multi-Tenant Environments

## The problem: dashboards don't scale by default

One challenge I've encountered when working with customers running Grafana Cloud is maintaining dashboards across multiple tenants.

Imagine a customer running a central Grafana Cloud stack that needs to observe telemetry from several environments or data origins: production, staging, EU and US.

Each tenant has its own Prometheus/Mimir, Loki and Tempo datasources, but the customer wants a consistent dashboard experience across all of them.

The problem is that Grafana dashboards often contain hardcoded datasource UIDs at panel level. This creates a dependency between the dashboard and the specific datasource it was originally built against.

As the number of tenants grows, so does the maintenance burden:

- Adding a new tenant can require updating existing dashboards.
- Dashboards become difficult to reuse across environments.
- Changes need to be replicated across multiple panels and dashboards.
- Maintaining consistency becomes increasingly challenging.

I wanted to find a way to decouple dashboards from individual datasource configurations, allowing customers to scale their observability setup without continuously maintaining dashboard definitions.

The objective was simple: **build dashboards once and make them work consistently across multiple tenants.**

## The solution: dashboard-level datasource variables

The key insight was to move datasource selection from individual panels to the dashboard level.

Grafana supports variables of type `Datasource`, which allow us to dynamically identify datasources based on their plugin type and name.

Instead of hardcoding a datasource UID in every panel, we define a variable once and reference it throughout the dashboard.

For example, we can define three variables:

| Variable | Plugin type | Regex |
|---|---|---|
| `ds_metrics` | Prometheus | `^acme-.*-metrics$` |
| `ds_logs` | Loki | `^acme-.*-logs$` |
| `ds_traces` | Tempo | `^acme-.*-traces$` |

A Prometheus panel would then reference the variable:

```json
"datasource": {
  "type": "prometheus",
  "uid": "${ds_metrics}"
}
```

The same principle applies to Loki and Tempo.

This introduces an abstraction between the dashboard and the underlying datasource configuration. Panels no longer need to know the UID of a particular tenant's datasource.

### The importance of naming conventions

This approach depends on one important prerequisite: datasource names must follow a consistent naming convention.

For example:

| Signal | Naming pattern | Example |
|---|---|---|
| Metrics | `acme-<tenant>-metrics` | `acme-prod-metrics` |
| Logs | `acme-<tenant>-logs` | `acme-prod-logs` |
| Traces | `acme-<tenant>-traces` | `acme-prod-traces` |

The regex uses this convention to identify the relevant datasources.

Anchoring the regex with `^` and `$` ensures that only names matching the complete pattern are considered. However, it doesn't guarantee a single match. The variable's selection behaviour needs to reflect whether the dashboard targets one tenant or compares multiple tenants.

This naming convention should be agreed upon before provisioning datasources or modifying dashboards. Changing it later means revisiting the variables across the dashboard collection.

## Getting the foundations right

Before implementing the approach, there are a few things worth considering.

**1. Audit existing dashboards**

Understand how many dashboards exist, how many unique datasource UIDs are referenced and whether any references are already broken.

This helps establish the migration scope and identify existing dependencies.

**2. Provision datasources first**

All tenant-specific datasources must exist in the central Grafana Cloud stack before implementing the variables.

Each datasource needs the correct remote query endpoint, authentication credentials and name.

Ideally, manage these through Terraform or provisioning files rather than manually through the Grafana UI. This makes the configuration reproducible and version-controlled.

**3. Validate before rolling out**

Test datasource connectivity in Grafana Explore and verify that the variables resolve as expected.

Start with a small number of dashboards before applying the pattern across the entire collection. Validate the resulting dashboards and review changes before deploying them.

For larger migrations, tools such as the `gcx` CLI can help manage dashboard definitions as local resources, making bulk updates and version control considerably easier.

## Proof of concept

To validate the approach, I built a small test environment with three Prometheus datasources:

| Datasource | Origin |
|---|---|
| `demo-hub-prom` | Hub stack |
| `demo-eu-prom` | Remote EU stack |
| `demo-us-prom` | Remote US stack |

The central `hub-stack` acted as the query hub, with two remote stacks exposed as external Prometheus datasources.

I created a dashboard with a datasource variable matching:

```regex
^demo-.*-prom$
```

The dashboard included queries against the `sm_check_info` metric from the different Prometheus sources, allowing me to validate the approach with multiple datasources within the same dashboard.

The proof of concept demonstrated that we could standardise datasource references without introducing tenant-specific dependencies into individual panels.

## Beyond standardisation: dashboard governance

Although the initial motivation was to solve datasource management across tenants, this approach also creates an opportunity to improve dashboard governance.

Once dashboards are managed as version-controlled resources, customers can introduce a more consistent lifecycle for dashboard changes:

- Standardised datasource references across dashboards.
- Version-controlled configuration and change history.
- Consistent deployment and validation processes.
- Easier onboarding of new tenants.
- Less manual maintenance as environments grow.

The main takeaway is that multi-tenant dashboard management shouldn't require maintaining separate dashboard configurations for every data origin.

By introducing a datasource abstraction at dashboard level and combining it with consistent naming conventions and infrastructure-as-code, we can make dashboards significantly more portable and maintainable.

**The goal is not just to make dashboards work across tenants. It's to make adding a new tenant a datasource configuration task, rather than another dashboard maintenance project.**