const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MM-Form API',
      version: '1.0.0',
      description: 'Google Forms benzeri form sistemi - Backend API Dokumentasiyası',
      contact: {
        name: 'MM-Form Support',
        email: 'support@mmform.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:5000/api',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          required: ['finCode', 'firstName', 'lastName', 'fatherName'],
          properties: {
            id: { type: 'integer', description: 'İstifadəçi ID-si' },
            finCode: { type: 'string', pattern: '^[0-9A-Z]{7}$', description: '7 simvolu FinKod (rəqəm və böyük hərflər)' },
            pagonNo: { type: 'string', description: 'Pagon nömrəsi (4 rəqəm)' },
            firstName: { type: 'string', maxLength: 50 },
            lastName: { type: 'string', maxLength: 50 },
            fatherName: { type: 'string', maxLength: 50 },
            college: { type: 'string', nullable: true },
            score: { type: 'number', nullable: true, description: 'Topladığı bal' },
            troopTypeId: { type: 'integer', nullable: true },
            civilSpecialtyId: { type: 'integer', nullable: true },
            militarySpecialtyId: { type: 'integer', nullable: true },
            assignedMilitarySpecialtyId: { type: 'integer', nullable: true },
            bachelorSpecialtyId: { type: 'integer', nullable: true },
            militaryUcotSpecialtyId: { type: 'integer', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        TroopType: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            isActive: { type: 'boolean' },
            quota: { type: 'integer', description: 'Kvota' }
          }
        },
        MilitarySpecialty: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            isActive: { type: 'boolean' },
            quota: { type: 'integer' },
            rating: { type: 'integer', minimum: 1, maximum: 10 }
          }
        },
        CivilSpecialty: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            isActive: { type: 'boolean' },
            quota: { type: 'integer' }
          }
        },
        BachelorSpecialty: {
          type: 'object',
          properties: { id: { type: 'integer' }, name: { type: 'string' }, isActive: { type: 'boolean' } }
        },
        MilitaryUcotSpecialty: {
          type: 'object',
          properties: { id: { type: 'integer' }, name: { type: 'string' }, isActive: { type: 'boolean' } }
        },
        Dependency: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            troopTypeId: { type: 'integer' },
            civilSpecialtyId: { type: 'integer' },
            militarySpecialtyId: { type: 'integer' }
          }
        },
        UserPreference: {
          type: 'object',
          properties: {
            userId: { type: 'integer' },
            troopTypeId: { type: 'integer' },
            civilSpecialtyId: { type: 'integer' },
            militarySpecialtyId: { type: 'integer' },
            preferenceRank: { type: 'integer', minimum: 1 }
          }
        },
        AllocationResult: {
          type: 'object',
          properties: {
            assignedCount: { type: 'integer' },
            skippedCount: { type: 'integer' },
            assigned: { type: 'array', items: { type: 'object' } },
            skipped: { type: 'array', items: { type: 'object' } }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  msg: { type: 'string' },
                  param: { type: 'string' },
                  location: { type: 'string' }
                }
              }
            }
          }
        },
        Success: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' }
          }
        }
      }
    }
  },
  // JSDoc bloklarını həm routes, həm də docs qovluqlarından toplayırıq
  apis: ['./routes/**/*.js', './server.js', './docs/**/*.js'],
};

const specs = swaggerJsdoc(options);

module.exports = specs;
